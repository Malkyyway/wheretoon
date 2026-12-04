// Sinkronisasi List Saya (localStorage) <-> tabel Supabase `reading_list`.
//
// Cara kerja, sengaja dibuat sederhana biar gampang diikuti Mal:
// - Tamu (belum login): semua tetap localStorage seperti sekarang, file
//   ini tidak ngapa-ngapain. Jadi situs tidak rusak kalau user belum login.
// - Login: sekali saat halaman dimuat, isi DB dan localStorage digabung.
//   Per judul, yang `updatedAt`-nya paling baru yang menang (aturan yang
//   sama seperti yang ditulis di login-bagian-database-tabel.txt). Hasil
//   gabungan disimpan ke localStorage, dan entri local yang lebih baru
//   di-upload ke DB. Ini migrasi satu kali jalan yang otomatis.
// - Sesudah itu: tiap kali list berubah di browser (event
//   "wheretoon:list-changed" yang sudah dikirim saveList di tracker.ts),
//   selisihnya dikirim ke DB (tambah/ubah -> upsert, hapus -> delete).
//   Jadi TrackerControls, QuickAddButton, dan /list-saya tidak perlu
//   diubah sama sekali - mereka tetap memanggil saveList seperti biasa.
//
// Keamanan: semua query lewat publishable key + RLS tabel reading_list
// (tiap user hanya bisa baca/ubah baris dengan user_id = dirinya sendiri),
// jadi tidak ada yang bisa mengintip list orang lain.

import { createClient } from "@/lib/supabase/client";
import {
  getListSnapshot,
  loadList,
  saveList,
  type ListStatus,
  type ReadingList,
} from "@/lib/tracker";

interface DbRow {
  user_id: string;
  title_slug: string;
  status: ListStatus;
  chapter: number;
  updated_at: string;
}

type SupabaseBrowserClient = ReturnType<typeof createClient>;

// Snapshot list terakhir yang sudah sama antara local dan DB. Dipakai
// untuk menghitung selisih saat list berubah, supaya tidak upload ulang
// seluruh list setiap kali user menekan tombol.
let lastSynced: ReadingList | null = null;
let currentUserId: string | null = null;
let watcherAttached = false;
let syncRunning = false;

function rowToEntry(row: DbRow) {
  return {
    slug: row.title_slug,
    status: row.status,
    chapter: row.chapter,
    updatedAt: new Date(row.updated_at).getTime() || 0,
  };
}

/** Ambil seluruh isi tabel reading_list milik user ini. */
async function fetchDbList(
  supabase: SupabaseBrowserClient,
  userId: string,
): Promise<ReadingList> {
  const { data, error } = await supabase
    .from("reading_list")
    .select("user_id, title_slug, status, chapter, updated_at")
    .eq("user_id", userId);
  if (error || !data) return {};
  const list: ReadingList = {};
  for (const row of data as DbRow[]) {
    list[row.title_slug] = rowToEntry(row);
  }
  return list;
}

/** Gabung local + DB. Per judul, entri dengan updatedAt terbaru menang;
    kalau sama persis, versi local yang dipakai. */
export function mergeLists(local: ReadingList, db: ReadingList): ReadingList {
  const merged: ReadingList = { ...db };
  for (const [slug, entry] of Object.entries(local)) {
    const dbEntry = db[slug];
    if (!dbEntry || entry.updatedAt >= dbEntry.updatedAt) {
      merged[slug] = entry;
    }
  }
  return merged;
}

function sameList(a: ReadingList, b: ReadingList): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** Kirim selisih prev -> next ke DB: entri baru/berubah di-upsert,
    entri yang hilang di-delete. */
async function pushDiff(
  supabase: SupabaseBrowserClient,
  userId: string,
  prev: ReadingList,
  next: ReadingList,
): Promise<void> {
  // Bandingkan per-field (bukan referensi) supaya tidak upload ulang
  // entri yang isinya sama persis.
  const toUpsert = Object.entries(next).filter(([slug, entry]) => {
    const old = prev[slug];
    return (
      !old ||
      old.status !== entry.status ||
      old.chapter !== entry.chapter ||
      old.updatedAt !== entry.updatedAt
    );
  });
  if (toUpsert.length > 0) {
    const { error } = await supabase.from("reading_list").upsert(
      toUpsert.map(([, entry]) => ({
        user_id: userId,
        title_slug: entry.slug,
        status: entry.status,
        chapter: entry.chapter,
        updated_at: new Date(entry.updatedAt).toISOString(),
      })),
    );
    if (error) return;
  }
  const removed = Object.keys(prev).filter((slug) => !(slug in next));
  for (const slug of removed) {
    await supabase
      .from("reading_list")
      .delete()
      .eq("user_id", userId)
      .eq("title_slug", slug);
  }
}

/**
 * Sinkronisasi saat login / saat halaman dimuat dalam keadaan login.
 * Mengembalikan true kalau user sedang login (dan sync jalan), false
 * kalau tamu (tidak ngapa-ngapain, localStorage tetap dipakai).
 */
export async function syncListOnLogin(): Promise<boolean> {
  if (syncRunning) return currentUserId !== null;
  syncRunning = true;
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      currentUserId = null;
      lastSynced = null;
      return false;
    }
    currentUserId = user.id;
    const db = await fetchDbList(supabase, user.id);
    // Baca local SETELAH fetch selesai: perubahan yang user buat selama
    // fetch berjalan (mis. menekan quick-add sebelum sync selesai) harus
    // ikut ke merge. Kalau local dibaca sebelum fetch, saveList(merged)
    // di bawah akan menimpa perubahan itu dan entrinya hilang dari
    // local maupun DB. Dari titik ini sampai saveList tidak ada await,
    // jadi tidak ada perubahan yang bisa menyelinap di tengah.
    const local = loadList();
    const merged = mergeLists(local, db);
    // Catat dulu sebagai sudah sinkron SEBELUM saveList, karena saveList
    // memicu event "wheretoon:list-changed" dan watcher akan membandingkan
    // list baru dengan snapshot ini (selisihnya kosong, jadi tidak ada
    // upload ganda).
    lastSynced = merged;
    if (!sameList(local, merged)) saveList(merged);
    await pushDiff(supabase, user.id, db, merged);
    lastSynced = merged;
    return true;
  } catch {
    return currentUserId !== null;
  } finally {
    syncRunning = false;
  }
}

/** Dipanggil saat user logout: lupakan snapshot DB-nya. */
export function clearSyncState(): void {
  currentUserId = null;
  lastSynced = null;
}

/**
 * Pasang sekali: tiap kali list berubah di browser, kirim selisihnya ke
 * DB (hanya kalau sedang login). Dipanggil dari <ReadingListSync />.
 */
export function startListWatcher(): void {
  if (watcherAttached || typeof window === "undefined") return;
  watcherAttached = true;
  window.addEventListener("wheretoon:list-changed", () => {
    void (async () => {
      if (!currentUserId || !lastSynced) return;
      const current = getListSnapshot();
      if (sameList(current, lastSynced)) return;
      const prev = lastSynced;
      lastSynced = current;
      try {
        const supabase = createClient();
        await pushDiff(supabase, currentUserId, prev, current);
      } catch {
        // Gagal kirim (mis. offline): list lokal tetap benar, dan sync
        // berikutnya saat halaman dimuat akan mengulang pengiriman ini.
      }
    })();
  });
}
