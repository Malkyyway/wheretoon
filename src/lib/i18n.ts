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
    listStorageNoteSynced: "Data tersimpan di akunmu dan tersinkron di semua device.",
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
    navLogin: "Masuk",
    navLogout: "Keluar",
    authTitleLogin: "Masuk ke WhereToon",
    authTitleRegister: "Buat akun WhereToon",
    authEmail: "Email",
    authPassword: "Password",
    authPasswordHint: "Minimal 6 karakter",
    authSubmitLogin: "Masuk",
    authSubmitRegister: "Daftar",
    authNoAccount: "Belum punya akun?",
    authRegisterLink: "Daftar di sini",
    authHasAccount: "Sudah punya akun?",
    authLoginLink: "Masuk di sini",
    authCheckEmail:
      "Cek email kamu - kami mengirim link konfirmasi. Klik link itu untuk mengaktifkan akunmu.",
    authErrorDefault: "Terjadi kesalahan. Coba lagi.",
    authProcessing: "Memproses...",
    authUsername: "Username",
    authUsernameHint: "3-20 karakter, huruf, angka, dan underscore saja",
    authUsernameError:
      "Username harus 3-20 karakter dan hanya boleh huruf, angka, dan underscore",
    authOrContinue: "atau lanjut dengan",
    authContinueGoogle: "Lanjut dengan Google",
    authContinueFacebook: "Lanjut dengan Facebook",
    authContinueDiscord: "Lanjut dengan Discord",
    authCallbackError: "Login gagal. Coba lagi.",
    authForgotLink: "Lupa password?",
    authTitleForgot: "Lupa Password",
    authForgotDesc:
      "Masukkan email akunmu - kami kirim link untuk reset password.",
    authForgotSubmit: "Kirim link reset",
    authForgotSent:
      "Link reset sudah dikirim ke email kamu. Cek inbox dan folder spam, lalu klik link di email itu.",
    authForgotBack: "Kembali masuk",
    authTitleReset: "Reset Password",
    authNewPassword: "Password baru",
    authConfirmPassword: "Konfirmasi password baru",
    authResetHint: "Minimal 8 karakter",
    authResetSubmit: "Simpan password baru",
    authResetMismatch: "Password baru dan konfirmasinya tidak sama.",
    authResetTooShort: "Password baru minimal 8 karakter.",
    authResetSuccess:
      "Password berhasil diganti. Kamu bisa masuk dengan password barumu.",
    authResetNoSession:
      "Buka halaman ini lewat link reset yang kami kirim ke email kamu. Kalau belum minta link, minta dulu di halaman lupa password.",
    authResetRequestLink: "Minta link reset",
    footerLegal: "Legal",
    footerTerms: "Ketentuan Layanan",
    footerPrivacy: "Kebijakan Privasi",
    legalTermsTitle: "Ketentuan Layanan",
    legalTermsIntro:
      "Terakhir diperbarui: 4 Desember 2026. Dengan memakai WhereToon, kamu menyetujui ketentuan di bawah ini. Kami menulisnya dengan bahasa yang sederhana supaya mudah dipahami.",
    termsAboutTitle: "1. Apa itu WhereToon",
    termsAboutBody:
      "WhereToon adalah agregator komik legal. Kami mengumpulkan tautan baca resmi dari platform seperti WEBTOON, Tappytoon, Manta, dan Manga Plus, supaya kamu bisa menemukan komik dan membacanya di sumber resmi. WhereToon tidak menyimpan atau menampilkan konten komik itu sendiri.",
    termsAccountsTitle: "2. Akun",
    termsAccountsBody:
      "Kamu bisa membuat akun dengan email dan password, atau masuk lewat Google, Facebook, atau Discord. Kamu bertanggung jawab atas akun dan passwordmu - jangan dibagikan ke orang lain. Kalau kamu merasa akunmu dipakai orang lain, segera ganti passwordmu atau hubungi kami.",
    termsListTitle: "3. List bacaan",
    termsListBody:
      "Akunmu bisa menyimpan list bacaan: judul komik, status baca (lagi dibaca, mau dibaca, selesai), dan progres chapter. Data ini tersimpan di akunmu dan tersinkron di semua device yang kamu pakai untuk masuk.",
    termsUseTitle: "4. Penggunaan yang wajar",
    termsUseBody:
      "Gunakan WhereToon dengan wajar. Dilarang menyalahgunakan layanan, misalnya membanjiri server dengan permintaan otomatis, mencoba mengakses akun orang lain, atau memakai situs ini untuk hal yang melanggar hukum. Kami bisa membatasi atau menutup akun yang melanggar ketentuan ini.",
    termsLinksTitle: "5. Tautan ke pihak ketiga",
    termsLinksBody:
      "Semua tautan baca mengarah ke platform resmi di luar WhereToon. Kami tidak mengontrol isi, harga, atau ketersediaan di platform tersebut - aturan dan ketentuan platform itu berlaku di sana.",
    termsChangesTitle: "6. Perubahan layanan dan ketentuan",
    termsChangesBody:
      "Layanan dan ketentuan ini bisa berubah seiring waktu, misalnya saat ada fitur baru. Perubahan besar akan kami sampaikan di situs. Kalau kamu tetap memakai WhereToon setelah perubahan berlaku, berarti kamu menyetujui ketentuan yang baru.",
    termsContactTitle: "7. Hubungi kami",
    termsContactBody:
      "Ada pertanyaan tentang ketentuan ini? Hubungi kami lewat email di bawah ini.",
    legalPrivacyTitle: "Kebijakan Privasi",
    legalPrivacyIntro:
      "Terakhir diperbarui: 4 Desember 2026. Halaman ini menjelaskan data apa yang kami kumpulkan, kenapa kami mengumpulkannya, dan apa yang tidak kami lakukan dengan datamu.",
    privacyCollectTitle: "1. Data yang kami kumpulkan",
    privacyCollectBody:
      "Kalau kamu membuat akun, kami menyimpan email dan username yang kamu isi. Kalau masuk lewat Google, Facebook, atau Discord, kami menerima nama dan email dari provider tersebut. Kalau kamu memakai List Saya, kami menyimpan judul komik, status baca, dan progres chapter di akunmu. Preferensi tema dan bahasa tersimpan di browser kamu sendiri (localStorage), bukan di server kami.",
    privacyWhyTitle: "2. Kenapa data itu dikumpulkan",
    privacyWhyBody:
      "Data akun dipakai supaya kamu bisa masuk dan memakai List Saya di semua device. Tanpa akun, list bacaanmu hanya tersimpan di satu browser. Kami tidak memakai datamu untuk hal lain.",
    privacyNoTitle: "3. Yang tidak kami lakukan",
    privacyNoBody:
      "Kami tidak menjual datamu, tidak menampilkan iklan, dan tidak memakai layanan analitik pihak ketiga untuk melacakmu. Data kamu tidak dibagikan ke pihak lain kecuali yang disebut di bawah ini.",
    privacyThirdTitle: "4. Pihak ketiga",
    privacyThirdBody:
      "Akun dan data list bacaanmu disimpan di Supabase, dan situs ini di-host di Vercel. Google, Facebook, dan Discord hanya dipakai untuk login - mereka tidak menerima data list bacaanmu. Platform komik resmi (WEBTOON, Tappytoon, Manta, Manga Plus) punya kebijakan privasinya sendiri saat kamu membuka tautan mereka.",
    privacyCookiesTitle: "5. Cookie dan penyimpanan lokal",
    privacyCookiesBody:
      "Kami memakai cookie dan localStorage di browser kamu untuk menjaga sesi login dan menyimpan preferensi tema dan bahasa. Tidak ada cookie pelacak iklan.",
    privacyDeleteTitle: "6. Penyimpanan dan penghapusan data",
    privacyDeleteBody:
      "Data akunmu tersimpan selama akunmu aktif. Kalau kamu mau menghapus akun dan seluruh datamu, kirim email ke alamat di bawah ini dengan subjek 'Hapus Akun'. Kami akan menghapus akun dan semua baris list bacaanmu. Setelah dihapus, data tidak bisa dikembalikan.",
    privacyAudienceTitle: "7. Pengguna",
    privacyAudienceBody:
      "WhereToon adalah situs untuk pembaca umum. Kami tidak mengumpulkan data dari anak-anak secara khusus, dan akun dibuat oleh pengguna sendiri.",
    privacyContactTitle: "8. Hubungi kami",
    privacyContactBody:
      "Ada pertanyaan tentang privasi atau permintaan penghapusan data? Hubungi kami lewat email di bawah ini.",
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
    listStorageNoteSynced: "Saved to your account and synced across devices.",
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
    navLogin: "Sign in",
    navLogout: "Sign out",
    authTitleLogin: "Sign in to WhereToon",
    authTitleRegister: "Create a WhereToon account",
    authEmail: "Email",
    authPassword: "Password",
    authPasswordHint: "At least 6 characters",
    authSubmitLogin: "Sign in",
    authSubmitRegister: "Sign up",
    authNoAccount: "No account yet?",
    authRegisterLink: "Sign up here",
    authHasAccount: "Already have an account?",
    authLoginLink: "Sign in here",
    authCheckEmail:
      "Check your email - we sent a confirmation link. Click it to activate your account.",
    authErrorDefault: "Something went wrong. Try again.",
    authProcessing: "Processing...",
    authUsername: "Username",
    authUsernameHint: "3-20 characters, letters, numbers, and underscores only",
    authUsernameError:
      "Username must be 3-20 characters and contain only letters, numbers, and underscores",
    authOrContinue: "or continue with",
    authContinueGoogle: "Continue with Google",
    authContinueFacebook: "Continue with Facebook",
    authContinueDiscord: "Continue with Discord",
    authCallbackError: "Sign-in failed. Try again.",
    authForgotLink: "Forgot password?",
    authTitleForgot: "Forgot Password",
    authForgotDesc:
      "Enter your account email - we will send you a password reset link.",
    authForgotSubmit: "Send reset link",
    authForgotSent:
      "The reset link has been sent to your email. Check your inbox and spam folder, then click the link in the email.",
    authForgotBack: "Back to sign in",
    authTitleReset: "Reset Password",
    authNewPassword: "New password",
    authConfirmPassword: "Confirm new password",
    authResetHint: "At least 8 characters",
    authResetSubmit: "Save new password",
    authResetMismatch: "The new password and its confirmation do not match.",
    authResetTooShort: "The new password must be at least 8 characters.",
    authResetSuccess:
      "Your password has been changed. You can now sign in with your new password.",
    authResetNoSession:
      "Open this page through the reset link we sent to your email. If you have not requested a link yet, request one from the forgot password page.",
    authResetRequestLink: "Request a reset link",
    footerLegal: "Legal",
    footerTerms: "Terms of Service",
    footerPrivacy: "Privacy Policy",
    legalTermsTitle: "Terms of Service",
    legalTermsIntro:
      "Last updated: December 4, 2026. By using WhereToon, you agree to the terms below. We wrote them in plain language so they are easy to understand.",
    termsAboutTitle: "1. What WhereToon is",
    termsAboutBody:
      "WhereToon is a legal comics aggregator. We collect official reading links from platforms such as WEBTOON, Tappytoon, Manta, and Manga Plus, so you can find comics and read them on the official source. WhereToon does not host or display the comics themselves.",
    termsAccountsTitle: "2. Accounts",
    termsAccountsBody:
      "You can create an account with an email and password, or sign in with Google, Facebook, or Discord. You are responsible for your account and password - do not share them with anyone. If you think someone else is using your account, change your password right away or contact us.",
    termsListTitle: "3. Reading list",
    termsListBody:
      "Your account can store a reading list: comic titles, reading status (reading, want to read, completed), and chapter progress. This data is saved to your account and synced across every device you sign in on.",
    termsUseTitle: "4. Acceptable use",
    termsUseBody:
      "Use WhereToon fairly. Do not abuse the service, for example by flooding our servers with automated requests, trying to access someone else's account, or using the site for anything illegal. We may restrict or close accounts that break these terms.",
    termsLinksTitle: "5. Links to third parties",
    termsLinksBody:
      "All reading links go to official platforms outside WhereToon. We do not control their content, prices, or availability - the rules of those platforms apply there.",
    termsChangesTitle: "6. Changes to the service and terms",
    termsChangesBody:
      "The service and these terms may change over time, for example when new features arrive. We will announce major changes on the site. If you keep using WhereToon after a change takes effect, you accept the updated terms.",
    termsContactTitle: "7. Contact us",
    termsContactBody:
      "Questions about these terms? Reach us at the email below.",
    legalPrivacyTitle: "Privacy Policy",
    legalPrivacyIntro:
      "Last updated: December 4, 2026. This page explains what data we collect, why we collect it, and what we do not do with your data.",
    privacyCollectTitle: "1. Data we collect",
    privacyCollectBody:
      "If you create an account, we store the email and username you provide. If you sign in with Google, Facebook, or Discord, we receive your name and email from that provider. If you use My List, we store comic titles, reading status, and chapter progress on your account. Theme and language preferences are stored in your own browser (localStorage), not on our servers.",
    privacyWhyTitle: "2. Why we collect it",
    privacyWhyBody:
      "Account data lets you sign in and use My List on every device. Without an account, your reading list is only stored in one browser. We do not use your data for anything else.",
    privacyNoTitle: "3. What we do not do",
    privacyNoBody:
      "We do not sell your data, show ads, or use third-party analytics to track you. Your data is not shared with anyone except as described below.",
    privacyThirdTitle: "4. Third parties",
    privacyThirdBody:
      "Your account and reading-list data are stored on Supabase, and this site is hosted on Vercel. Google, Facebook, and Discord are only used for sign-in - they do not receive your reading-list data. Official comic platforms (WEBTOON, Tappytoon, Manta, Manga Plus) have their own privacy policies when you open their links.",
    privacyCookiesTitle: "5. Cookies and local storage",
    privacyCookiesBody:
      "We use cookies and localStorage in your browser to keep you signed in and to remember your theme and language preferences. There are no advertising tracking cookies.",
    privacyDeleteTitle: "6. Storage and deletion",
    privacyDeleteBody:
      "Your account data is kept while your account is active. To delete your account and all your data, email the address below with the subject 'Delete Account'. We will delete the account and all of your reading-list rows. Deleted data cannot be recovered.",
    privacyAudienceTitle: "7. Who this is for",
    privacyAudienceBody:
      "WhereToon is a general-audience site for comic readers. We do not specifically collect data from children, and accounts are created by users themselves.",
    privacyContactTitle: "8. Contact us",
    privacyContactBody:
      "Questions about privacy or a data deletion request? Reach us at the email below.",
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
