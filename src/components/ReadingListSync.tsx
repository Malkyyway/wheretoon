"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { saveList } from "@/lib/tracker";
import {
  clearSyncState,
  startListWatcher,
  syncListOnLogin,
} from "@/lib/reading-list-sync";

/**
 * Komponen tak terlihat yang dipasang sekali di layout. Tugasnya:
 * 1. Saat halaman dimuat dalam keadaan login -> gabungkan localStorage
 *    dengan tabel reading_list (migrasi otomatis, lihat reading-list-sync.ts).
 * 2. Pasang watcher supaya perubahan list berikutnya ikut terkirim ke DB.
 * 3. Kalau user login/logout di tab ini -> sync ulang / bersihkan state.
 *
 * Tamu tidak merasakan apa-apa: syncListOnLogin langsung pulang (false)
 * dan list tetap sepenuhnya localStorage.
 */
export default function ReadingListSync() {
  useEffect(() => {
    void syncListOnLogin();
    startListWatcher();
    const supabase = createClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN") void syncListOnLogin();
      if (event === "SIGNED_OUT") {
        clearSyncState();
        // Hapus juga salinan lokalnya: isinya sudah aman di DB (hasil
        // merge saat login), dan tamu berikutnya di browser ini tidak
        // boleh melihat list milik akun yang baru saja logout.
        saveList({});
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  return null;
}
