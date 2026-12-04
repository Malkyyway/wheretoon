import type { Title, TitleStatus } from "@/data/titles";
import { STATUS_LABEL } from "@/data/titles";

/** Locale situs: Indonesia (default) atau English. */
export type Locale = "id" | "en";

export const LOCALE_STORAGE_KEY = "wheretoon:locale";

/** Tentukan locale awal dari bahasa perangkat: id -> ID, lainnya -> EN. */
export function localeFromNavigator(): Locale {
  if (typeof navigator === "undefined") return "id";
  const lang = (navigator.language || "").toLowerCase();
  return lang.startsWith("id") ? "id" : "en";
}

/**
 * Kamus teks UI. Semua string situs (bukan data judul) tinggal di sini.
 * Aturan gaya: tidak ada karakter strip panjang di string mana pun,
 * pakai "-" bila perlu.
 */
export const STRINGS = {
  id: {
    navHome: "Beranda",
    navLatest: "Update Terbaru",
    navAll: "Semua Judul",
    navPopular: "Populer",
    navMyList: "List Saya",
    navSearchPlaceholder: "Cari judul, penulis...",
    navSearchOpen: "Buka pencarian",
    themeChoose: "Pilih tema",
    themeClose: "Tutup menu tema",
    themeLight: "Terang",
    themeDark: "Gelap",
    themeSystem: "Sistem",
    localeChoose: "Pilih bahasa",
    footerDesc:
      "WhereToon adalah agregator komik legal - kami tidak menyimpan konten berhak cipta. Semua tautan baca mengarah ke platform resmi (WEBTOON, Tappytoon, Manta). Dukung kreator dengan membaca di sumber resmi.",
    footerExplore: "Jelajahi",
    footerPlatform: "Platform",
    footerMade: "© 2026 WhereToon. Dibuat untuk pembaca komik Indonesia.",
    footerRights: "Semua judul dan merek adalah milik pemegang haknya.",
    heroBadge: "Agregator Komik Legal",
    heroTitleA: "Cari komik,",
    heroTitleB: "baca di tempat resmi.",
    heroDesc:
      "WhereToon mengumpulkan link baca resmi dari WEBTOON, Tappytoon, dan platform legal lainnya - plus tracker biar kamu nggak lupa sudah baca sampai chapter berapa.",
    heroExplore: "Jelajahi katalog",
    heroMyList: "List saya",
    heroGenres: "Langsung ke genre",
    homeLatest: "Update Terbaru",
    homeLatestDesc: "Episode terbaru yang terverifikasi",
    homePopular: "Populer",
    homePopularDesc: "Paling banyak dibaca minggu ini",
    seeAll: "Lihat semua",
    showing: "Menampilkan",
    showingOf: "dari",
    showingTitles: "judul",
    catalogEmpty:
      "Tidak ada judul yang cocok dengan pencarian kamu. Coba kata kunci atau genre lain.",
    catalogAria: "Katalog semua judul",
    filterSearchPlaceholder: "Cari judul, penulis... (mis. Solo Leveling)",
    filterSearchSr: "Cari judul",
    filterStatus: "Status",
    filterSort: "Urutkan",
    filterAll: "Semua",
    filterGenreAria: "Filter genre",
    sortDefault: "Default",
    sortLatest: "Terbaru",
    sortAZ: "A-Z",
    sortChapter: "Chapter terbanyak",
    sortPopular: "Terpopuler",
    statusCompleted: "Tamat",
    searchQuick: "Pencarian cepat",
    searchClose: "Tutup pencarian",
    searchPlaceholder: "Cari judul, penulis, genre...",
    searchCloseBtn: "Tutup",
    searchResults: "Hasil pencarian",
    searchBrowse: "Jelajahi katalog",
    searchEmpty: "Tidak ada judul yang cocok dengan pencarian kamu.",
    searchSeeAll: "Lihat semua hasil",
    searchEsc: "Esc untuk menutup",
    randomComic: "Komik acak",
    randomOpen: "Buka komik acak",
    share: "Bagikan",
    shareCopied: "Link disalin",
    shareWhatsapp: "Bagikan ke WhatsApp",
    shareText: "Baca legal di WhereToon",
    trackerTitle: "Tracker baca",
    trackerStatusAria: "Status baca",
    trackerReading: "Lagi dibaca",
    trackerPlan: "Mau dibaca",
    trackerCompleted: "Selesai",
    trackerDecChapter: "Kurangi chapter",
    trackerIncChapter: "Tambah chapter",
    trackerChapterNum: "Nomor chapter",
    trackerLastRead: "chapter terakhir dibaca",
    trackerLinkNote: "Tautan membuka halaman judul di platform resmi.",
    trackerRemove: "Hapus dari list saya",
    trackerEmpty:
      "Belum ada di list kamu. Pilih status di atas untuk mulai melacak progres baca judul ini. Data tersimpan di browser kamu.",
    quickAdd: "Tambah ke List Saya",
    quickRemove: "Sudah di list - klik untuk menghapus",
    quickAddAria: "Tambah",
    quickRemoveAria: "Hapus",
    quickAddAriaSuffix: "ke List Saya",
    quickRemoveAriaSuffix: "dari List Saya",
    pagination: "Paginasi",
    paginationPrev: "Sebelumnya",
    paginationNext: "Berikutnya",
    paginationPrevAria: "Ke halaman sebelumnya",
    paginationNextAria: "Ke halaman berikutnya",
    paginationPageAria: "Ke halaman",
    detailBack: "Kembali ke katalog",
    detailCatalogCrumb: "Katalog",
    detailAuthor: "Penulis",
    detailYear: "Tahun",
    detailChapters: "Total chapter",
    detailUpdated: "Update terakhir",
    detailComic: "Komik",
    detailStatsAria: "Statistik popularitas per sumber",
    detailViews: "tayangan",
    detailSubs: "pelanggan",
    detailReadOn: "Baca di",
    detailReadOnDesc:
      "Link di bawah mengarah ke platform resmi. WhereToon tidak menyimpan konten komik - silakan baca di sumber resminya untuk mendukung kreator.",
    detailLang: "Bahasa:",
    detailRelated: "Mirip dengan ini",
    detailNotFound: "Judul tidak ditemukan",
    listTitle: "List Saya",
    listEmptySub: "List bacaanmu masih kosong.",
    listSummaryReading: "lagi dibaca",
    listSummaryPlan: "mau dibaca",
    listSummaryCompleted: "selesai",
    listStorageNote: "Data tersimpan di browser ini (localStorage).",
    listStatTotal: "Total judul",
    listStatReading: "Lagi dibaca",
    listStatCompleted: "Selesai",
    listStatPlan: "Mau dibaca",
    listStatChapters: "Total chapter dibaca",
    listEmptyTitle: "List bacaanmu masih kosong",
    listEmptyDesc:
      "Buka halaman judul lalu pilih status “Lagi dibaca” atau “Mau dibaca”. Progress chapter-nya otomatis tersimpan di sini.",
    listExplore: "Jelajahi katalog",
    listContinue: "Lanjutkan membaca",
    listRemoveAria: "Hapus",
    listRemoveAriaSuffix: "dari list",
    pageAllTitle: "Semua Judul",
    pageAllDesc:
      "Katalog kurasi dengan tautan baca resmi - tanpa situs bajakan.",
    pageAllLoading: "Memuat katalog...",
    pagePopularTitle: "Populer",
    pagePopularDesc: "Diurutkan berdasarkan jumlah tayangan",
    pageRecentTitle: "Update Terbaru",
    pageRecentDesc: "Episode terbaru yang terverifikasi",
  },
  en: {
    navHome: "Home",
    navLatest: "Latest Updates",
    navAll: "All Titles",
    navPopular: "Popular",
    navMyList: "My List",
    navSearchPlaceholder: "Search titles, authors...",
    navSearchOpen: "Open search",
    themeChoose: "Choose theme",
    themeClose: "Close theme menu",
    themeLight: "Light",
    themeDark: "Dark",
    themeSystem: "System",
    localeChoose: "Choose language",
    footerDesc:
      "WhereToon is a legal comics aggregator - we do not host copyrighted content. All reading links go to official platforms (WEBTOON, Tappytoon, Manta). Support creators by reading on the official source.",
    footerExplore: "Explore",
    footerPlatform: "Platform",
    footerMade: "© 2026 WhereToon. Made for comic readers.",
    footerRights: "All titles and trademarks belong to their respective owners.",
    heroBadge: "Legal Comics Aggregator",
    heroTitleA: "Find comics,",
    heroTitleB: "read them on official sites.",
    heroDesc:
      "WhereToon gathers official reading links from WEBTOON, Tappytoon, and other legal platforms - plus a tracker so you never forget which chapter you reached.",
    heroExplore: "Browse the catalog",
    heroMyList: "My list",
    heroGenres: "Jump to a genre",
    homeLatest: "Latest Updates",
    homeLatestDesc: "Latest verified episodes",
    homePopular: "Popular",
    homePopularDesc: "Most read this week",
    seeAll: "See all",
    showing: "Showing",
    showingOf: "of",
    showingTitles: "titles",
    catalogEmpty:
      "No titles match your search. Try a different keyword or genre.",
    catalogAria: "All titles catalog",
    filterSearchPlaceholder: "Search titles, authors... (e.g. Solo Leveling)",
    filterSearchSr: "Search titles",
    filterStatus: "Status",
    filterSort: "Sort by",
    filterAll: "All",
    filterGenreAria: "Filter by genre",
    sortDefault: "Default",
    sortLatest: "Latest",
    sortAZ: "A-Z",
    sortChapter: "Most chapters",
    sortPopular: "Most popular",
    statusCompleted: "Completed",
    searchQuick: "Quick search",
    searchClose: "Close search",
    searchPlaceholder: "Search titles, authors, genres...",
    searchCloseBtn: "Close",
    searchResults: "Search results",
    searchBrowse: "Browse the catalog",
    searchEmpty: "No titles match your search.",
    searchSeeAll: "See all results",
    searchEsc: "Esc to close",
    randomComic: "Random comic",
    randomOpen: "Open a random comic",
    share: "Share",
    shareCopied: "Link copied",
    shareWhatsapp: "Share to WhatsApp",
    shareText: "Read legally on WhereToon",
    trackerTitle: "Reading tracker",
    trackerStatusAria: "Reading status",
    trackerReading: "Reading",
    trackerPlan: "Want to read",
    trackerCompleted: "Completed",
    trackerDecChapter: "Decrease chapter",
    trackerIncChapter: "Increase chapter",
    trackerChapterNum: "Chapter number",
    trackerLastRead: "last chapter read",
    trackerLinkNote: "This link opens the title page on the official platform.",
    trackerRemove: "Remove from my list",
    trackerEmpty:
      "Not in your list yet. Pick a status above to start tracking your progress for this title. Your data is stored in your browser.",
    quickAdd: "Add to My List",
    quickRemove: "Already in your list - click to remove",
    quickAddAria: "Add",
    quickRemoveAria: "Remove",
    quickAddAriaSuffix: "to My List",
    quickRemoveAriaSuffix: "from My List",
    pagination: "Pagination",
    paginationPrev: "Previous",
    paginationNext: "Next",
    paginationPrevAria: "Go to previous page",
    paginationNextAria: "Go to next page",
    paginationPageAria: "Go to page",
    detailBack: "Back to catalog",
    detailCatalogCrumb: "Catalog",
    detailAuthor: "Author",
    detailYear: "Year",
    detailChapters: "Total chapters",
    detailUpdated: "Last update",
    detailComic: "Comic",
    detailStatsAria: "Popularity stats per source",
    detailViews: "views",
    detailSubs: "subscribers",
    detailReadOn: "Read on",
    detailReadOnDesc:
      "The links below go to official platforms. WhereToon does not host comic content - please read on the official source to support the creators.",
    detailLang: "Language:",
    detailRelated: "Similar to this",
    detailNotFound: "Title not found",
    listTitle: "My List",
    listEmptySub: "Your reading list is empty.",
    listSummaryReading: "reading",
    listSummaryPlan: "want to read",
    listSummaryCompleted: "completed",
    listStorageNote: "Your data is stored in this browser (localStorage).",
    listStatTotal: "Total titles",
    listStatReading: "Reading",
    listStatCompleted: "Completed",
    listStatPlan: "Want to read",
    listStatChapters: "Total chapters read",
    listEmptyTitle: "Your reading list is empty",
    listEmptyDesc:
      "Open a title page and pick “Reading” or “Want to read”. Your chapter progress is saved here automatically.",
    listExplore: "Browse the catalog",
    listContinue: "Continue reading",
    listRemoveAria: "Remove",
    listRemoveAriaSuffix: "from list",
    pageAllTitle: "All Titles",
    pageAllDesc:
      "A curated catalog with official reading links - no piracy sites.",
    pageAllLoading: "Loading catalog...",
    pagePopularTitle: "Popular",
    pagePopularDesc: "Ranked by total views",
    pageRecentTitle: "Latest Updates",
    pageRecentDesc: "Latest verified episodes",
  },
} as const;

export type StringKey = keyof typeof STRINGS.id;

/** Ambil satu string UI untuk locale aktif. */
export function t(locale: Locale, key: StringKey): string {
  return STRINGS[locale][key];
}

/** Label status judul per locale (ongoing sama di kedua bahasa). */
export function statusLabel(locale: Locale, status: TitleStatus): string {
  if (locale === "en" && status === "completed") return STRINGS.en.statusCompleted;
  return STATUS_LABEL[status];
}

/** Label status tracker per locale. */
export function trackerStatusLabel(
  locale: Locale,
  status: "reading" | "plan" | "completed",
): string {
  if (locale === "en") {
    return status === "reading"
      ? STRINGS.en.trackerReading
      : status === "plan"
        ? STRINGS.en.trackerPlan
        : STRINGS.en.trackerCompleted;
  }
  return status === "reading"
    ? STRINGS.id.trackerReading
    : status === "plan"
      ? STRINGS.id.trackerPlan
      : STRINGS.id.trackerCompleted;
}

/** Label bahasa link per locale (id/en/ko). */
export function languageLabel(locale: Locale, lang: string): string {
  if (locale === "en") {
    if (lang === "id") return "Indonesian";
    if (lang === "en") return "English";
    if (lang === "ko") return "Korean";
    return lang;
  }
  if (lang === "id") return "Indonesia";
  if (lang === "en") return "Inggris";
  if (lang === "ko") return "Korea";
  return lang;
}

/** Label akses link per locale. */
export function accessLabel(locale: Locale, access: string): string {
  if (locale === "en") {
    if (access === "free") return "Free";
    if (access === "freemium") return "Partially free";
    if (access === "subscription") return "Subscription";
    if (access === "purchase") return "Purchase";
    return access;
  }
  if (access === "free") return "Gratis";
  if (access === "freemium") return "Gratis sebagian";
  if (access === "subscription") return "Langganan";
  if (access === "purchase") return "Beli";
  return access;
}

/** Ringkas angka tayangan/pelanggan: ID "1,3 Miliar / 4,2 Jt / 414,6 Rb", EN "1.3B / 4.2M / 414.6K". */
export function formatCompact(n: number, locale: Locale): string {
  if (locale === "en") {
    const trim1 = (x: number) =>
      x.toLocaleString("en-US", { maximumFractionDigits: 1 });
    if (n >= 1_000_000_000) return `${trim1(n / 1_000_000_000)}B`;
    if (n >= 1_000_000) return `${trim1(n / 1_000_000)}M`;
    if (n >= 1_000) return `${trim1(n / 1_000)}K`;
    return n.toLocaleString("en-US");
  }
  const trim1 = (x: number) =>
    x.toLocaleString("id-ID", { maximumFractionDigits: 1 });
  if (n >= 1_000_000_000) return `${trim1(n / 1_000_000_000)} Miliar`;
  if (n >= 1_000_000) return `${trim1(n / 1_000_000)} Jt`;
  if (n >= 1_000) return `${trim1(n / 1_000)} Rb`;
  return n.toLocaleString("id-ID");
}

/** Format tanggal ISO (YYYY-MM-DD) per locale, mis. ID "1 Des 2026", EN "Dec 1, 2026". */
export function formatDate(iso: string, locale: Locale): string {
  const d = new Date(`${iso}T00:00:00`);
  return d.toLocaleDateString(locale === "en" ? "en-US" : "id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** Format tanggal pendek untuk kartu: ID "1 Des", EN "Dec 1". */
export function formatDateShort(iso: string, locale: Locale): string {
  const d = new Date(`${iso}T00:00:00`);
  return d.toLocaleDateString(locale === "en" ? "en-US" : "id-ID", {
    day: "numeric",
    month: "short",
  });
}

/**
 * Sinopsis sesuai locale: EN pakai synopsisEn bila ada, kalau tidak
 * jatuh ke synopsis (ID, atau teks Inggris aslinya bila tidak ada versi ID).
 */
export function synopsisFor(title: Title, locale: Locale): string {
  if (locale === "en") return title.synopsisEn ?? title.synopsis;
  return title.synopsis;
}

/** Opsi sortir katalog per locale (nilai sort tetap sama, hanya label). */
export function sortOptions(locale: Locale): { value: string; label: string }[] {
  return [
    { value: "default", label: t(locale, "sortDefault") },
    { value: "terbaru", label: t(locale, "sortLatest") },
    { value: "az", label: t(locale, "sortAZ") },
    { value: "chapter", label: t(locale, "sortChapter") },
    { value: "populer", label: t(locale, "sortPopular") },
  ];
}
