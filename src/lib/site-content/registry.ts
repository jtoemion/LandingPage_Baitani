// Structured content registry for the landing page.
// Each entry is one editable value shown on the site. `default` is the seed:
// the value the landing page showed when this feature was added.
// Components read values through useSiteContent(); the portal editor renders
// these entries grouped by `group`.

export type ScalarFieldType = 'text' | 'longtext' | 'url' | 'image';
export type FieldType = ScalarFieldType | 'list' | 'items';

export interface ItemField {
  key: string;
  label: string;
  type: ScalarFieldType;
}

export interface SiteField {
  key: string;
  group: string;
  label: string;
  type: FieldType;
  default: string | string[] | Record<string, string>[];
  /** For `items`: the editable fields of each record. */
  itemFields?: ItemField[];
  /** For `list`: a starting value for newly added rows. */
  itemDefault?: string;
}

/** A data-URL image (upload) or a normal URL/path. */
export const MAX_IMAGE_CHARS = 700_000; // ~512 KB binary as base64

const NAV_LINKS = [
  { label: 'BERANDA', sectionId: 'hero', pageHref: '/' },
  { label: 'TENTANG KAMI', sectionId: 'identitas', pageHref: '/tentang-kami' },
  { label: 'ACARA KITA', sectionId: 'acara', pageHref: '/acara' },
  { label: 'LOKASI & IBADAH', sectionId: 'lokasi', pageHref: '/#lokasi' },
  { label: 'KOI', sectionId: 'connect-group', pageHref: '/connect-group' },
  { label: 'GEMBALA', sectionId: 'pastor', pageHref: '/gembala' },
  { label: 'SOROTAN', sectionId: 'sorotan', pageHref: '/sorotan' },
  { label: 'PERSEMBAHAN', sectionId: 'persembahan', pageHref: '/persembahan' },
];

const FOOTER_QUICK_LINKS = [
  { label: 'Beranda Utama', href: '/' },
  { label: 'Tentang Kami & Pengakuan Iman', href: '/tentang-kami' },
  { label: 'Acara & Agenda Kegiatan', href: '/acara' },
  { label: 'Lokasi & Jadwal Ibadah', href: '/#lokasi' },
  { label: 'Komunitas Iman (KOI)', href: '/connect-group' },
  { label: 'Gembala & Pelayanan', href: '/gembala' },
  { label: 'Sorotan & Dokumentasi', href: '/sorotan' },
  { label: 'Informasi Persembahan', href: '/persembahan' },
  { label: 'Portal Jemaat', href: '/portal/login' },
  { label: 'Saya Jemaat Baru', href: '/koneksi' },
];

const HERO_SLIDES = [
  {
    id: 'rumah-kasih',
    badge: 'GEREJA BAPTIS INDONESIA BAITANI',
    title: 'RUMAH KASIH',
    titleAccent: 'BAGI SETIAP JIWA',
    subtitle: 'Gereja Baptis Indonesia Baitani • Sukabumi',
    description: 'Sebuah persekutuan keluarga beriman di Sukabumi untuk berakar dalam firman kebenaran, bertumbuh dalam anugerah, dan saling melayani dalam kasih persaudaraan Kristus.',
    primaryCtaText: 'LOKASI & INFORMASI IBADAH',
    primaryCtaHref: '#lokasi',
    secondaryCtaText: 'INSTAGRAM RESMI',
    secondaryCtaHref: 'https://www.instagram.com/gbibaitanisukabumi/',
    imageUrl: '/images/ibadah/ibadah-raya.jpeg',
    altText: 'Ibadah Raya dan Puji-Pujian Gereja Baptis Indonesia Baitani Sukabumi',
  },
  {
    id: 'bertumbuh-bersama',
    badge: 'WARGA JEMAAT & PERSEKUTUAN',
    title: 'KASIH YANG',
    titleAccent: 'MEMPERSATUKAN',
    subtitle: 'Bertumbuh Bersama Dalam Kristus',
    description: 'Membangun keintiman doa korporat yang kokoh, kesatuan hati jemaat, dan pertumbuhan rohani bersama keluarga dan sahabat beriman.',
    primaryCtaText: 'LOKASI PERSEKUTUAN',
    primaryCtaHref: '#lokasi',
    secondaryCtaText: 'PENGAKUAN IMAN KAMI',
    secondaryCtaHref: '/tentang-kami',
    imageUrl: '/images/diakonia/diakonia-kegiatan.jpeg',
    altText: 'Persekutuan Keluarga & Jemaat Baitani Sukabumi',
  },
  {
    id: 'generasi-muda',
    badge: 'PERSEKUTUAN GENERASI MUDA',
    title: 'BERTUMBUH',
    titleAccent: 'BERSAMA',
    subtitle: 'Berakar Kuat Dalam Firman',
    description: 'Wadah pembinaan generasi muda untuk berakar dalam kebenaran firman Allah, berkarakter mulia, dan menjadi berkat bagi sesama.',
    primaryCtaText: 'LOKASI PERSEKUTUAN',
    primaryCtaHref: '#lokasi',
    secondaryCtaText: 'KOMUNITAS IMAN (KOI)',
    secondaryCtaHref: '/connect-group',
    imageUrl: '/images/pelayanan/youth-activity-1.jpeg',
    altText: 'Persekutuan Generasi Muda Baitani Sukabumi',
  },
  {
    id: 'komunitas-iman',
    badge: 'KOMUNITAS IMAN (KOI)',
    title: 'KOMUNITAS',
    titleAccent: 'IMAN',
    subtitle: 'Persekutuan Komunitas Iman (KOI)',
    description: 'Temukan keluarga rohani yang saling menopang, belajar firman bersama, dan merayakan kasih karunia Tuhan dalam kelompok Komunitas Iman (KOI).',
    primaryCtaText: 'TENTANG KOI',
    primaryCtaHref: '/connect-group',
    secondaryCtaText: 'SAYA JEMAAT BARU',
    secondaryCtaHref: '/koneksi',
    imageUrl: '/images/koi/koi-persekutuan.jpeg',
    altText: 'Persekutuan Komunitas Iman KOI Baitani Sukabumi',
  },
];

const HERO_SLIDE_FIELDS: ItemField[] = [
  { key: 'id', label: 'ID slide', type: 'text' },
  { key: 'badge', label: 'Badge', type: 'text' },
  { key: 'title', label: 'Judul', type: 'text' },
  { key: 'titleAccent', label: 'Judul aksen', type: 'text' },
  { key: 'subtitle', label: 'Subjudul', type: 'text' },
  { key: 'description', label: 'Deskripsi', type: 'longtext' },
  { key: 'primaryCtaText', label: 'Teks CTA utama', type: 'text' },
  { key: 'primaryCtaHref', label: 'URL CTA utama', type: 'url' },
  { key: 'secondaryCtaText', label: 'Teks CTA kedua', type: 'text' },
  { key: 'secondaryCtaHref', label: 'URL CTA kedua', type: 'url' },
  { key: 'imageUrl', label: 'Gambar latar', type: 'image' },
  { key: 'altText', label: 'Alt gambar', type: 'text' },
];

const LOCATION_SCHEDULES = [
  { name: 'Ibadah Raya 1 (Pagi)', day: 'Setiap Minggu', time: '07:00 WIB', location: 'Gedung Gereja Baitani', audience: 'Semua Usia', badge: 'Utama' },
  { name: 'Sekolah Minggu (Asuhan s.d. Senior 2)', day: 'Setiap Minggu', time: '08:30 WIB', location: 'Ruang Kelas Kategorial Gereja', audience: 'Asuhan s.d. Senior 2', badge: 'Kategorial' },
  { name: 'Ibadah Raya 2 (Siang)', day: 'Setiap Minggu', time: '10:00 WIB', location: 'Gedung Gereja Baitani', audience: 'Semua Usia', badge: 'Utama' },
  { name: 'Jam Doa Syafaat', day: 'Setiap Rabu', time: '18:00 WIB', location: 'Gedung Gereja Baitani', audience: 'Semua Usia', badge: 'Doa' },
];

const SCHEDULE_FIELDS: ItemField[] = [
  { key: 'name', label: 'Nama ibadah', type: 'text' },
  { key: 'day', label: 'Hari', type: 'text' },
  { key: 'time', label: 'Jam', type: 'text' },
  { key: 'location', label: 'Lokasi', type: 'text' },
  { key: 'audience', label: 'Peserta', type: 'text' },
  { key: 'badge', label: 'Badge', type: 'text' },
];

export const SITE_FIELDS: SiteField[] = [
  // ---- Hero ----
  { key: 'hero.slides', group: 'Hero', label: 'Slide hero', type: 'items', itemFields: HERO_SLIDE_FIELDS, default: HERO_SLIDES },
  { key: 'hero.slideAriaLabel', group: 'Hero', label: 'Label aksesibel slide', type: 'text', default: 'Slide hero' },

  // ---- Marquee ----
  { key: 'marquee.theme', group: 'Marquee', label: 'Tema tahunan (teks berjalan)', type: 'longtext',
    default: 'HUT KE-63: DISCIPLE MAKER ✦ GEREJA MISIONER ✦ CINTA TUHAN, MENGASIHI SESAMA, MENJANGKAU DUNIA ✦ DARI SUKABUMI SAMPAI KE UJUNG BUMI' },

  // ---- Navbar ----
  { key: 'navbar.logoAlt', group: 'Navbar', label: 'Alt logo', type: 'text', default: 'Logo GBI Baitani Sukabumi' },
  { key: 'navbar.brandMain', group: 'Navbar', label: 'Nama merek', type: 'text', default: 'BAITANI' },
  { key: 'navbar.brandSub', group: 'Navbar', label: 'Sub merek', type: 'text', default: 'SUKABUMI' },
  { key: 'navbar.menuLabel', group: 'Navbar', label: 'Label menu', type: 'text', default: 'MENU' },
  { key: 'navbar.portalCta', group: 'Navbar', label: 'Teks tombol portal', type: 'text', default: 'PORTAL JEMAAT' },
  { key: 'navbar.links', group: 'Navbar', label: 'Menu navigasi', type: 'items',
    itemFields: [
      { key: 'label', label: 'Label', type: 'text' },
      { key: 'sectionId', label: 'ID section', type: 'text' },
      { key: 'pageHref', label: 'Href', type: 'url' },
    ],
    default: NAV_LINKS },

  // ---- Footer ----
  { key: 'footer.logoAlt', group: 'Footer', label: 'Alt logo', type: 'text', default: 'Logo GBI Baitani Sukabumi' },
  { key: 'footer.brandMain', group: 'Footer', label: 'Nama merek', type: 'text', default: 'BAITANI' },
  { key: 'footer.brandSub', group: 'Footer', label: 'Sub merek', type: 'text', default: 'SUKABUMI' },
  { key: 'footer.description', group: 'Footer', label: 'Deskripsi gereja', type: 'longtext',
    default: 'Gereja Baptis Indonesia Baitani, Sukabumi. Gereja Misioner yang berakar dalam Firman Tuhan, bertumbuh dalam kasih Kristus, dengan kerinduan memuridkan dari Sukabumi sampai ke ujung bumi.' },
  { key: 'footer.instagramUrl', group: 'Footer', label: 'URL Instagram', type: 'url', default: 'https://www.instagram.com/gbibaitanisukabumi/' },
  { key: 'footer.instagramLabel', group: 'Footer', label: 'Label Instagram', type: 'text', default: '@gbibaitanisukabumi' },
  { key: 'footer.facebookUrl', group: 'Footer', label: 'URL Facebook', type: 'url', default: 'https://www.facebook.com/search/top?q=GBI%20baitani' },
  { key: 'footer.facebookLabel', group: 'Footer', label: 'Label Facebook', type: 'text', default: 'Facebook: GBI baitani' },
  { key: 'footer.youtubeUrl', group: 'Footer', label: 'URL YouTube', type: 'url', default: 'https://www.youtube.com/results?search_query=Baptis+Baitani' },
  { key: 'footer.youtubeLabel', group: 'Footer', label: 'Label YouTube', type: 'text', default: 'YouTube: Baptis Baitani' },
  { key: 'footer.exploreHeading', group: 'Footer', label: 'Judul kolom jelajahi', type: 'text', default: 'JELAJAHI' },
  { key: 'footer.quickLinks', group: 'Footer', label: 'Tautan cepat', type: 'items',
    itemFields: [
      { key: 'label', label: 'Label', type: 'text' },
      { key: 'href', label: 'Href', type: 'url' },
    ],
    default: FOOTER_QUICK_LINKS },
  { key: 'footer.serviceHeading', group: 'Footer', label: 'Judul kolom ibadah', type: 'text', default: 'WAKTU IBADAH & SEKRETARIAT' },
  { key: 'footer.serviceSundayLabel', group: 'Footer', label: 'Label Ibadah Raya', type: 'text', default: 'Ibadah Raya (Minggu):' },
  { key: 'footer.serviceSundayText', group: 'Footer', label: 'Teks Ibadah Raya', type: 'longtext', default: '• Ibadah 1 (Pagi): 07.00 WIB\n• Ibadah 2 (Siang): 10.00 WIB' },
  { key: 'footer.servicePrayerLabel', group: 'Footer', label: 'Label Doa Syafaat', type: 'text', default: 'Jam Doa Syafaat (Rabu):' },
  { key: 'footer.servicePrayerText', group: 'Footer', label: 'Teks Doa Syafaat', type: 'longtext', default: '• Pukul 18.00 WIB di Gedung Gereja' },
  { key: 'footer.serviceOfficeLabel', group: 'Footer', label: 'Label Sekretariat', type: 'text', default: 'Jam Layanan Sekretariat:' },
  { key: 'footer.serviceOfficeText', group: 'Footer', label: 'Teks Sekretariat', type: 'longtext', default: '• Selasa – Minggu: 08.00 – 16.00 WIB\n(Hari Senin Libur / Tutup)' },
  { key: 'footer.contactHeading', group: 'Footer', label: 'Judul kolom kontak', type: 'text', default: 'KONTAK & LOKASI' },
  { key: 'footer.address', group: 'Footer', label: 'Alamat', type: 'text', default: 'Jl. R.E. Martadinata No. 86, Sukabumi, Jawa Barat' },
  { key: 'footer.whatsappLabel', group: 'Footer', label: 'Label WhatsApp', type: 'text', default: 'WhatsApp Sekretariat:' },
  { key: 'footer.whatsappNumber', group: 'Footer', label: 'Nomor WhatsApp', type: 'text', default: '081295859490' },
  { key: 'footer.whatsappUrl', group: 'Footer', label: 'URL WhatsApp', type: 'url', default: 'https://wa.me/6281295859490' },
  { key: 'footer.emailLabel', group: 'Footer', label: 'Label email', type: 'text', default: 'Email Resmi:' },
  { key: 'footer.email', group: 'Footer', label: 'Email', type: 'text', default: 'gerejabaitani232@gmail.com' },
  { key: 'footer.mapsUrl', group: 'Footer', label: 'URL Google Maps', type: 'url', default: 'https://www.google.com/maps/search/?api=1&query=Jl.+R.E.+Martadinata+No.+86+Sukabumi' },
  { key: 'footer.mapsLabel', group: 'Footer', label: 'Label Google Maps', type: 'text', default: 'Petunjuk Arah Google Maps' },
  { key: 'footer.copyright', group: 'Footer', label: 'Teks copyright (tanpa tahun)', type: 'text', default: 'GEREJA BAPTIS INDONESIA BAITANI, SUKABUMI. ALL RIGHTS RESERVED.' },
  { key: 'footer.location', group: 'Footer', label: 'Lokasi footer', type: 'text', default: 'SUKABUMI, JAWA BARAT' },

  // ---- Navbar extras ----
  { key: 'navbar.logoImage', group: 'Navbar', label: 'Gambar logo', type: 'image', default: '/images/logo/logo-baitani.jpeg' },
  { key: 'navbar.homeAriaLabel', group: 'Navbar', label: 'Label aksesibel logo', type: 'text', default: 'Gereja Baptis Indonesia Baitani Sukabumi Home' },
  { key: 'navbar.menuHeading', group: 'Navbar', label: 'Judul menu mobile', type: 'text', default: 'MENU UTAMA' },
  { key: 'navbar.languagePill', group: 'Navbar', label: 'Pil bahasa', type: 'text', default: 'ID' },
  { key: 'navbar.sayaBaruCta', group: 'Navbar', label: 'CTA saya baru (desktop)', type: 'text', default: 'SAYA BARU' },
  { key: 'navbar.sayaJemaatBaruCta', group: 'Navbar', label: 'CTA saya jemaat baru (mobile)', type: 'text', default: 'SAYA JEMAAT BARU' },
  { key: 'navbar.menuToggleLabel', group: 'Navbar', label: 'Label tombol menu', type: 'text', default: 'Toggle navigation menu' },
  { key: 'marquee.ariaLabel', group: 'Marquee', label: 'Label aksesibel marquee', type: 'text', default: 'Tema Tahunan Gereja' },
  { key: 'hero.dotLabelPrefix', group: 'Hero', label: 'Awalan label dot', type: 'text', default: 'Slide' },
  { key: 'hero.tabAriaPrefix', group: 'Hero', label: 'Awalan label tab slide', type: 'text', default: 'Pindah ke slide' },
  { key: 'hero.prevLabel', group: 'Hero', label: 'Label tombol sebelumnya', type: 'text', default: 'Slide sebelumnya' },
  { key: 'hero.nextLabel', group: 'Hero', label: 'Label tombol berikutnya', type: 'text', default: 'Slide berikutnya' },
  { key: 'hero.pauseLabel', group: 'Hero', label: 'Label jeda', type: 'text', default: 'Jeda carousel otomatis' },
  { key: 'hero.playLabel', group: 'Hero', label: 'Label putar', type: 'text', default: 'Mulai carousel otomatis' },

  // ---- Events carousel ----
  { key: 'events.eyebrow', group: 'Events', label: 'Eyebrow', type: 'text', default: 'AGENDA & WARTA PELAYANAN' },
  { key: 'events.title', group: 'Events', label: 'Judul', type: 'text', default: 'Acara & Kegiatan Jemaat' },
  { key: 'events.ctaText', group: 'Events', label: 'Teks CTA', type: 'text', default: 'PUSAT INFORMASI ACARA' },
  { key: 'events.ctaHref', group: 'Events', label: 'URL CTA', type: 'url', default: '/acara' },
  { key: 'events.card1Eyebrow', group: 'Events', label: 'Kartu 1 eyebrow', type: 'text', default: 'WARTA LISAN & TERTULIS' },
  { key: 'events.card1Title', group: 'Events', label: 'Kartu 1 judul', type: 'text', default: 'Warta Jemaat Mingguan' },
  { key: 'events.card1Body', group: 'Events', label: 'Kartu 1 isi', type: 'longtext', default: 'Seluruh agenda kebaktian khusus, persekutuan doa, kegiatan pemuda, dan program pelayanan jemaat diumumkan secara berkala saat Ibadah Raya hari Minggu atau melalui kanal resmi gereja.' },
  { key: 'events.card1Location', group: 'Events', label: 'Kartu 1 lokasi', type: 'text', default: 'Gedung Gereja Sukabumi' },
  { key: 'events.card1Link', group: 'Events', label: 'Kartu 1 teks tautan', type: 'text', default: 'Informasi Ibadah & Lokasi' },
  { key: 'events.card1LinkHref', group: 'Events', label: 'Kartu 1 URL tautan', type: 'url', default: '/#lokasi' },
  { key: 'events.card2Eyebrow', group: 'Events', label: 'Kartu 2 eyebrow', type: 'text', default: 'SIARAN DIGITAL TERKINI' },
  { key: 'events.card2Title', group: 'Events', label: 'Kartu 2 judul', type: 'text', default: 'Instagram @gbibaitanisukabumi' },
  { key: 'events.card2Body', group: 'Events', label: 'Kartu 2 isi', type: 'longtext', default: 'Untuk pemberitahuan kegiatan mendesak, dokumentasi foto pelayanan, dan pengumuman rohani terkini, silakan ikuti akun media sosial resmi Gereja Baptis Indonesia Baitani Sukabumi.' },
  { key: 'events.card2Handle', group: 'Events', label: 'Kartu 2 handle', type: 'text', default: '@gbibaitanisukabumi' },
  { key: 'events.card2Link', group: 'Events', label: 'Kartu 2 teks tautan', type: 'text', default: 'Buka Instagram' },
  { key: 'events.card2LinkHref', group: 'Events', label: 'Kartu 2 URL tautan', type: 'url', default: 'https://www.instagram.com/gbibaitanisukabumi/' },
  { key: 'events.stripTitle', group: 'Events', label: 'Judul strip', type: 'text', default: 'Pemberitahuan Resmi:' },
  { key: 'events.stripBody', group: 'Events', label: 'Isi strip', type: 'longtext', default: 'Silakan periksa pengumuman terbaru pada akun Instagram resmi @gbibaitanisukabumi atau tanyakan langsung saat hadir beribadah di gereja.' },
  { key: 'events.stripLink', group: 'Events', label: 'Tautan strip', type: 'text', default: 'Selengkapnya di Halaman Acara' },
  { key: 'events.stripLinkHref', group: 'Events', label: 'URL strip', type: 'url', default: '/acara' },

  // ---- Highlights gallery ----
  { key: 'highlights.eyebrow', group: 'Highlights', label: 'Eyebrow', type: 'text', default: 'DOKUMENTASI & PERSEKUTUAN RESMI' },
  { key: 'highlights.title', group: 'Highlights', label: 'Judul', type: 'text', default: 'Sorotan & Dokumentasi Jemaat' },
  { key: 'highlights.ctaText', group: 'Highlights', label: 'Teks CTA', type: 'text', default: 'PORTAL DOKUMENTASI' },
  { key: 'highlights.ctaHref', group: 'Highlights', label: 'URL CTA', type: 'url', default: '/sorotan' },
  { key: 'highlights.card1Badge', group: 'Highlights', label: 'Kartu 1 badge', type: 'text', default: 'PUBLIKASI DIGITAL RESMI' },
  { key: 'highlights.card1Title', group: 'Highlights', label: 'Kartu 1 judul', type: 'text', default: 'Dokumentasi di Instagram @gbibaitanisukabumi' },
  { key: 'highlights.card1Body', group: 'Highlights', label: 'Kartu 1 isi', type: 'longtext', default: 'Seluruh dokumentasi kegiatan ibadah raya, persekutuan doa, pembinaan pemuda, kegiatan anak-anak sekolah minggu, dan momen persekutuan jemaat diabadikan secara berkala dan terverifikasi pada feed serta sorotan cerita Instagram resmi.' },
  { key: 'highlights.card1Handle', group: 'Highlights', label: 'Kartu 1 handle', type: 'text', default: '@gbibaitanisukabumi' },
  { key: 'highlights.card1Source', group: 'Highlights', label: 'Kartu 1 catatan sumber', type: 'text', default: 'Sumber Foto & Video Sah' },
  { key: 'highlights.card1Cta', group: 'Highlights', label: 'Kartu 1 CTA', type: 'text', default: 'Lihat Dokumentasi di Instagram' },
  { key: 'highlights.card1Href', group: 'Highlights', label: 'Kartu 1 URL', type: 'url', default: 'https://www.instagram.com/gbibaitanisukabumi/' },
  { key: 'highlights.card2Badge', group: 'Highlights', label: 'Kartu 2 badge', type: 'text', default: 'PERSEKUTUAN JEMAAT LOKAL' },
  { key: 'highlights.card2Title', group: 'Highlights', label: 'Kartu 2 judul', type: 'text', default: 'Alami Kasih & Kehangatan Persekutuan Langsung' },
  { key: 'highlights.card2Body', group: 'Highlights', label: 'Kartu 2 isi', type: 'longtext', default: 'Dokumentasi paling indah adalah hadirat Tuhan dan kasih persaudaraan yang Anda alami sendiri. Pintu persekutuan Gereja Baptis Indonesia Baitani senantiasa terbuka menyambut Anda dan keluarga untuk bertumbuh bersama di Sukabumi.' },
  { key: 'highlights.card2Address', group: 'Highlights', label: 'Kartu 2 alamat', type: 'text', default: 'Jl. R.E. Martadinata No. 86, Sukabumi' },
  { key: 'highlights.card2Cta', group: 'Highlights', label: 'Kartu 2 CTA', type: 'text', default: 'Informasi Kunjungan & Lokasi' },
  { key: 'highlights.card2Href', group: 'Highlights', label: 'Kartu 2 URL', type: 'url', default: '/#lokasi' },
  { key: 'highlights.stripTitle', group: 'Highlights', label: 'Judul strip', type: 'text', default: 'Integritas Dokumentasi:' },
  { key: 'highlights.stripBody', group: 'Highlights', label: 'Isi strip', type: 'longtext', default: 'Gereja kami tidak menampilkan foto stok representasi sebagai dokumentasi kegiatan jemaat. Kunjungi akun media sosial resmi untuk melihat dokumentasi foto dan video asli.' },
  { key: 'highlights.stripLink', group: 'Highlights', label: 'Tautan strip', type: 'text', default: 'Selengkapnya di Halaman Sorotan' },
  { key: 'highlights.stripHref', group: 'Highlights', label: 'URL strip', type: 'url', default: '/sorotan' },

  // ---- Location & schedule ----
  { key: 'location.eyebrow', group: 'Location', label: 'Eyebrow', type: 'text', default: 'JADWAL IBADAH & LOKASI RESMI' },
  { key: 'location.title', group: 'Location', label: 'Judul', type: 'text', default: 'Hadir, Beribadah, & Bertumbuh Bersama' },
  { key: 'location.description', group: 'Location', label: 'Deskripsi', type: 'longtext', default: 'Pintu Gereja Baptis Indonesia Baitani di Sukabumi senantiasa terbuka menyambut Anda dan keluarga untuk bersekutu dan bertumbuh dalam iman.' },
  { key: 'location.churchEyebrow', group: 'Location', label: 'Eyebrow gereja', type: 'text', default: 'PUSAT PERSEKUTUAN & SEKRETARIAT' },
  { key: 'location.churchName', group: 'Location', label: 'Nama gereja', type: 'text', default: 'Gereja Baptis Indonesia Baitani' },
  { key: 'location.cityPill', group: 'Location', label: 'Pil kota', type: 'text', default: 'SUKABUMI, JAWA BARAT' },
  { key: 'location.badge', group: 'Location', label: 'Badge', type: 'text', default: 'GEREJA LOKAL RESMI' },
  { key: 'location.history', group: 'Location', label: 'Sejarah singkat', type: 'longtext', default: 'Melayani jemaat dan masyarakat Kota Sukabumi dengan kasih Kristus sejak 1963.' },
  { key: 'location.churchImage', group: 'Location', label: 'Gambar gedung', type: 'image', default: '/images/gedung/gedung-exterior.png' },
  { key: 'location.churchImageAlt', group: 'Location', label: 'Alt gambar gedung', type: 'text', default: 'Gedung Gereja Baptis Indonesia Baitani, Jl. R.E. Martadinata No. 86, Sukabumi' },
  { key: 'location.churchImageCaption', group: 'Location', label: 'Caption gambar', type: 'text', default: 'GEDUNG GEREJA RESMI' },
  { key: 'location.addressLabel', group: 'Location', label: 'Label alamat', type: 'text', default: 'Alamat Resmi:' },
  { key: 'location.address', group: 'Location', label: 'Alamat', type: 'text', default: 'Jl. R.E. Martadinata No. 86, Sukabumi, Jawa Barat' },
  { key: 'location.officeLabel', group: 'Location', label: 'Label sekretariat', type: 'text', default: 'Jam Layanan Sekretariat:' },
  { key: 'location.officeText', group: 'Location', label: 'Teks sekretariat', type: 'longtext', default: 'Selasa – Minggu: 08.00 – 16.00 WIB\n(Hari Senin Tutup / Libur)' },
  { key: 'location.contactLabel', group: 'Location', label: 'Label kontak', type: 'text', default: 'Kontak Sekretariat & WhatsApp:' },
  { key: 'location.whatsapp', group: 'Location', label: 'Nomor WhatsApp', type: 'text', default: '081295859490' },
  { key: 'location.whatsappUrl', group: 'Location', label: 'URL WhatsApp', type: 'url', default: 'https://wa.me/6281295859490' },
  { key: 'location.emailLabel', group: 'Location', label: 'Label email', type: 'text', default: 'Email Resmi:' },
  { key: 'location.email', group: 'Location', label: 'Email', type: 'text', default: 'gerejabaitani232@gmail.com' },
  { key: 'location.facilitiesHeading', group: 'Location', label: 'Judul fasilitas', type: 'text', default: 'SARANA & FASILITAS' },
  { key: 'location.facilities', group: 'Location', label: 'Daftar fasilitas', type: 'list',
    default: ['Gedung Ibadah Utama', 'Aula Persekutuan', 'Ruang Kelas Dewasa', 'Ruang Anak & Sekolah Minggu', 'Area Parkir Jemaat'] },
  { key: 'location.whatsappCta', group: 'Location', label: 'CTA WhatsApp', type: 'text', default: 'Hubungi WhatsApp Sekretariat' },
  { key: 'location.mapsCta', group: 'Location', label: 'CTA Google Maps', type: 'text', default: 'Petunjuk Arah Google Maps' },
  { key: 'location.mapsUrl', group: 'Location', label: 'URL Google Maps', type: 'url', default: 'https://www.google.com/maps/search/?api=1&query=Jl.+R.E.+Martadinata+No.+86+Sukabumi' },
  { key: 'location.instagramHandle', group: 'Location', label: 'Handle Instagram', type: 'text', default: '@gbibaitanisukabumi' },
  { key: 'location.instagramUrl', group: 'Location', label: 'URL Instagram', type: 'url', default: 'https://www.instagram.com/gbibaitanisukabumi/' },
  { key: 'location.scheduleTitle', group: 'Location', label: 'Judul jadwal', type: 'text', default: 'Jadwal Ibadah & Doa Rutin' },
  { key: 'location.scheduleBadge', group: 'Location', label: 'Badge jadwal', type: 'text', default: 'Resmi' },
  { key: 'location.schedules', group: 'Location', label: 'Daftar jadwal', type: 'items', itemFields: SCHEDULE_FIELDS, default: LOCATION_SCHEDULES },
  { key: 'location.noticeTitle', group: 'Location', label: 'Judul catatan', type: 'text', default: 'Persekutuan Kategorial & Komunitas Iman (KOI)' },
  { key: 'location.noticeBody', group: 'Location', label: 'Isi catatan', type: 'longtext', default: 'Jadwal Persekutuan Lansia (Selasa 13.00 WIB), Doa Syafaat (Rabu 18.00 WIB), Persekutuan Pria PBI (Kamis 19.00 WIB), Persekutuan Wanita WBI (Jumat 16.00 WIB), Pemuda & Remaja (Sabtu 17.00 WIB), serta kelompok KOI dapat dikonfirmasi ke sekretariat atau gembala.' },

  // ---- Footer extras ----
  { key: 'footer.logoImage', group: 'Footer', label: 'Gambar logo', type: 'image', default: '/images/logo/logo-baitani.jpeg' },
  { key: 'footer.instagramAriaLabel', group: 'Footer', label: 'Label aksesibel Instagram', type: 'text', default: 'Instagram Resmi Gereja Baptis Indonesia Baitani Sukabumi' },
  { key: 'footer.facebookAriaLabel', group: 'Footer', label: 'Label aksesibel Facebook', type: 'text', default: 'Facebook GBI baitani' },
  { key: 'footer.youtubeAriaLabel', group: 'Footer', label: 'Label aksesibel YouTube', type: 'text', default: 'YouTube Baptis Baitani' },

  // ---- Giving (persembahan) ----
  { key: 'giving.eyebrow', group: 'Giving', label: 'Eyebrow', type: 'text', default: 'PENATALAYANAN & PERSEMBAHAN KASIH' },
  { key: 'giving.title', group: 'Giving', label: 'Judul', type: 'text', default: 'Persembahan Jemaat' },
  { key: 'giving.description', group: 'Giving', label: 'Deskripsi', type: 'longtext', default: 'Mendukung pelayanan firman, pembinaan jemaat, dan aksi kasih bagi sesama melalui persembahan persepuluhan dan ucapan syukur.' },
  { key: 'giving.transferTitle', group: 'Giving', label: 'Judul transfer', type: 'text', default: 'Transfer Rekening Resmi Gereja' },
  { key: 'giving.transferBody', group: 'Giving', label: 'Isi transfer', type: 'longtext', default: 'Nomor rekening resmi Gereja Baptis Indonesia Baitani, Sukabumi dicantumkan dalam Warta Jemaat Mingguan atau dapat dikonfirmasikan langsung melalui bendahara jemaat guna menjamin keamanan transaksi.' },
  { key: 'giving.securityTitle', group: 'Giving', label: 'Judul keamanan', type: 'text', default: 'Akuntabilitas & Keamanan Jemaat' },
  { key: 'giving.securityBody', group: 'Giving', label: 'Isi keamanan', type: 'longtext', default: 'Konfirmasi nomor rekening resmi dapat dilakukan sebelum melakukan transfer persembahan persepuluhan atau dana diakonia.' },
  { key: 'giving.instagramCta', group: 'Giving', label: 'CTA Instagram', type: 'text', default: 'Konfirmasi via Instagram @gbibaitanisukabumi' },
  { key: 'giving.instagramUrl', group: 'Giving', label: 'URL Instagram', type: 'url', default: 'https://www.instagram.com/gbibaitanisukabumi/' },
  { key: 'giving.onsiteTitle', group: 'Giving', label: 'Judul onsite', type: 'text', default: 'Persembahan Onsite' },
  { key: 'giving.onsiteBody', group: 'Giving', label: 'Isi onsite', type: 'longtext', default: 'Persembahan tunai dan amplop syukur dapat dimasukkan langsung saat ibadah onsite berlangsung di gedung gereja:' },
  { key: 'giving.onsiteLocationTitle', group: 'Giving', label: 'Nama gedung', type: 'text', default: 'Gedung Gereja Baitani:' },
  { key: 'giving.onsiteLocation', group: 'Giving', label: 'Alamat onsite', type: 'text', default: 'Jl. R.E. Martadinata No. 86, Sukabumi' },
  { key: 'giving.quote', group: 'Giving', label: 'Kutipan', type: 'longtext', default: '“Hendaklah masing-masing memberikan menurut kerelaan hatinya, jangan dengan sedih hati atau karena paksaan, sebab Allah mengasihi orang yang memberi dengan sukacita.”' },
  { key: 'giving.quoteCite', group: 'Giving', label: 'Sumber kutipan', type: 'text', default: '— 2 KORINTUS 9:7' },
  { key: 'giving.moreCta', group: 'Giving', label: 'CTA selengkapnya', type: 'text', default: 'INFORMASI LENGKAP PERSEMBAHAN' },
  { key: 'giving.moreHref', group: 'Giving', label: 'URL selengkapnya', type: 'url', default: '/persembahan' },

  // ---- Pastor profile ----
  { key: 'pastor.image', group: 'Pastor', label: 'Foto gembala', type: 'image', default: '/images/gembala/pdt-kristianto-ibu-mexy.jpeg' },
  { key: 'pastor.imageAlt', group: 'Pastor', label: 'Alt foto', type: 'text', default: 'Foto Pdt. Kristianto dan Ibu Mexy JT — Gembala Gereja Baptis Indonesia Baitani Sukabumi' },
  { key: 'pastor.imageBadge', group: 'Pastor', label: 'Badge foto', type: 'text', default: 'GEMBALA JEMAAT' },
  { key: 'pastor.imageName', group: 'Pastor', label: 'Nama di foto', type: 'text', default: 'Pdt. Kristianto & Ibu Mexy JT' },
  { key: 'pastor.eyebrow', group: 'Pastor', label: 'Eyebrow', type: 'text', default: 'PELAYANAN GEMBALA JEMAAT' },
  { key: 'pastor.name', group: 'Pastor', label: 'Nama', type: 'text', default: 'Pdt. Kristianto & Ibu Mexy JT' },
  { key: 'pastor.bio1', group: 'Pastor', label: 'Bio 1', type: 'longtext', default: 'Pdt. Kristianto adalah Gembala Jemaat Gereja Baptis Indonesia Baitani, Sukabumi; Ibu Mexy JT adalah istrinya.' },
  { key: 'pastor.bio2', group: 'Pastor', label: 'Bio 2', type: 'longtext', default: 'Informasi lebih lanjut mengenai profil dan aktivitas pelayanan dapat dilihat melalui akun Instagram resmi gereja.' },
  { key: 'pastor.ctaText', group: 'Pastor', label: 'CTA profil', type: 'text', default: 'PROFIL GEMBALA & PELAYANAN' },
  { key: 'pastor.ctaHref', group: 'Pastor', label: 'URL profil', type: 'url', default: '/gembala' },
  { key: 'pastor.instagramAria', group: 'Pastor', label: 'Label aksesibel Instagram', type: 'text', default: 'Instagram Resmi Gereja Baitani Sukabumi' },
  { key: 'pastor.instagramHandle', group: 'Pastor', label: 'Handle Instagram', type: 'text', default: '@gbibaitanisukabumi' },
  { key: 'pastor.instagramUrl', group: 'Pastor', label: 'URL Instagram', type: 'url', default: 'https://www.instagram.com/gbibaitanisukabumi/' },

  // ---- Identity ----
  { key: 'identity.logoMark', group: 'Identity', label: 'Tanda logo', type: 'text', default: 'GBI' },
  { key: 'identity.mottoBadge', group: 'Identity', label: 'Badge motto', type: 'text', default: 'MOTTO SEJARAH' },
  { key: 'identity.motto', group: 'Identity', label: 'Motto', type: 'text', default: '“Dari Sukabumi sampai ke ujung bumi”' },
  { key: 'identity.narrative1', group: 'Identity', label: 'Narasi 1 (sebelum motto)', type: 'longtext', default: 'Gereja Baptis Indonesia Baitani, Sukabumi adalah persekutuan jemaat lokal yang berakar kuat dalam kebenaran Firman Tuhan, bertumbuh dalam kasih Kristus, dan berpegang teguh pada doktrin Alkitabiah dengan tekad misioner:' },
  { key: 'identity.narrative2', group: 'Identity', label: 'Narasi 2', type: 'longtext', default: 'Berlokasi di Jl. R.E. Martadinata No. 86, Sukabumi, kami rindu menjadi keluarga rohani yang hangat bagi setiap orang yang rindu mencari Tuhan, mengalami pemulihan, dan bertumbuh dalam persekutuan Komunitas Iman (KOI).' },
  { key: 'identity.visiLabel', group: 'Identity', label: 'Label visi', type: 'text', default: 'VISI GEREJA' },
  { key: 'identity.visiTitle', group: 'Identity', label: 'Judul visi', type: 'text', default: 'Gereja Misioner' },
  { key: 'identity.visiBody', group: 'Identity', label: 'Isi visi', type: 'longtext', default: 'Menjadi jemaat yang berakar pada Firman Allah, bertumbuh dalam persekutuan kasih, dan aktif diutus memberitakan kabar baik Kristus dari Sukabumi sampai ke ujung bumi.' },
  { key: 'identity.misiLabel', group: 'Identity', label: 'Label misi', type: 'text', default: 'MISI PELAYANAN' },
  { key: 'identity.misiTitle', group: 'Identity', label: 'Judul misi', type: 'text', default: 'Cinta Tuhan, Mengasihi Sesama, Menjangkau Dunia' },
  { key: 'identity.misiBody', group: 'Identity', label: 'Isi misi', type: 'longtext', default: 'Membangun kehidupan yang setia mengasihi Tuhan dalam penyembahan, saling menopang dalam Komunitas Iman (KOI), dan tekun memuridkan jiwa-jiwa bagi Kerajaan Allah.' },
  { key: 'identity.credoTitle', group: 'Identity', label: 'Judul kredo', type: 'text', default: 'Pengakuan Iman & Doktrin Kami' },
  { key: 'identity.credoBody', group: 'Identity', label: 'Isi kredo', type: 'longtext', default: 'Ajaran teologis Alkitabiah yang kami percayai dan pegang teguh bersama.' },
  { key: 'identity.credoAria', group: 'Identity', label: 'Label aksesibel kredo', type: 'text', default: 'Lihat Selengkapnya: Pengakuan Iman & Profil Gereja' },
  { key: 'identity.credoCta', group: 'Identity', label: 'CTA kredo', type: 'text', default: 'BACA PENGAKUAN IMAN' },
  { key: 'identity.credoHref', group: 'Identity', label: 'URL kredo', type: 'url', default: '/tentang-kami' },

  // ---- Connect group ----
  { key: 'connectGroup.eyebrow', group: 'ConnectGroup', label: 'Eyebrow', type: 'text', default: 'KOMUNITAS IMAN (KOI)' },
  { key: 'connectGroup.title', group: 'ConnectGroup', label: 'Judul', type: 'text', default: 'Persekutuan KOI' },
  { key: 'connectGroup.quote', group: 'ConnectGroup', label: 'Kutipan', type: 'text', default: '“Bertumbuh Bersama Dalam Kasih Kristus”' },
  { key: 'connectGroup.prevAria', group: 'ConnectGroup', label: 'Label foto sebelumnya', type: 'text', default: 'Foto Komunitas Iman sebelumnya' },
  { key: 'connectGroup.nextAria', group: 'ConnectGroup', label: 'Label foto berikutnya', type: 'text', default: 'Foto Komunitas Iman berikutnya' },
  { key: 'connectGroup.photos', group: 'ConnectGroup', label: 'Foto carousel', type: 'items',
    itemFields: [
      { key: 'title', label: 'Judul', type: 'text' },
      { key: 'image', label: 'Gambar', type: 'image' },
      { key: 'category', label: 'Kategori', type: 'text' },
    ],
    default: [
      { title: 'Persekutuan Komunitas Iman (KOI)', image: '/images/koi/koi-persekutuan.jpeg', category: 'Komunitas Iman (KOI)' },
      { title: 'Kelas Pemuridan & Pendalaman Firman', image: '/images/pelayanan/pemuridan.jpeg', category: 'Pemuridan & Pengajaran' },
      { title: 'Persekutuan Keluarga & Jemaat', image: '/images/diakonia/diakonia-kegiatan.jpeg', category: 'Keluarga & Sahabat Seiman' },
      { title: 'Youth & Young Generation Fellowship', image: '/images/pelayanan/youth-activity-2.jpeg', category: 'Pemuda & Remaja (PKMB/PKRB)' },
      { title: 'Kebersamaan Generasi Muda & Anak', image: '/images/pelayanan/youth-activity-1.jpeg', category: 'Retreat & Outdoor Fellowship' },
      { title: 'Pelayanan Kasih & Pembinaan Jemaat', image: '/images/diakonia/diakonia-sembako.jpeg', category: 'Diakonia & Pelayanan' },
    ] },
  { key: 'connectGroup.narrative', group: 'ConnectGroup', label: 'Narasi', type: 'longtext', default: 'Komunitas Iman (KOI) adalah persekutuan jemaat Gereja Baptis Indonesia Baitani, Sukabumi untuk saling menguatkan melalui doa, berbagi firman, dan membangun persahabatan sejati yang berakar dalam Kristus.' },
  { key: 'connectGroup.cta', group: 'ConnectGroup', label: 'CTA', type: 'text', default: 'GABUNG KOMUNITAS IMAN (KOI)' },
  { key: 'connectGroup.ctaHref', group: 'ConnectGroup', label: 'URL CTA', type: 'url', default: '/connect-group' },

  // ---- Campus locator ----
  { key: 'campus.eyebrow', group: 'Campus', label: 'Eyebrow', type: 'text', default: 'GEREJA LOKAL' },
  { key: 'campus.title', group: 'Campus', label: 'Judul', type: 'text', default: 'Lokasi Ibadah Jemaat' },
  { key: 'campus.backCta', group: 'Campus', label: 'CTA beranda', type: 'text', default: 'PETUNJUK LOKASI DI BERANDA' },
  { key: 'campus.backHref', group: 'Campus', label: 'URL beranda', type: 'url', default: '/#lokasi' },
  { key: 'campus.city', group: 'Campus', label: 'Kota', type: 'text', default: 'Sukabumi' },
  { key: 'campus.province', group: 'Campus', label: 'Provinsi', type: 'text', default: 'Jawa Barat' },
  { key: 'campus.name', group: 'Campus', label: 'Nama gereja', type: 'text', default: 'Gereja Baptis Indonesia Baitani, Sukabumi' },
  { key: 'campus.address', group: 'Campus', label: 'Alamat', type: 'text', default: 'Jl. R.E. Martadinata No. 86, Sukabumi, Jawa Barat' },
  { key: 'campus.description', group: 'Campus', label: 'Deskripsi', type: 'longtext', default: 'Gereja Baptis Indonesia Baitani adalah jemaat lokal di Kota Sukabumi, Jawa Barat. Konfirmasi jam ibadah dan persekutuan rutin dapat ditanyakan langsung ke sekretariat gereja atau melalui akun Instagram resmi @gbibaitanisukabumi.' },
  { key: 'campus.mapsCta', group: 'Campus', label: 'CTA maps', type: 'text', default: 'PETUNJUK ARAH GOOGLE MAPS' },
  { key: 'campus.mapsUrl', group: 'Campus', label: 'URL maps', type: 'url', default: 'https://www.google.com/maps/search/?api=1&query=Jl.+R.E.+Martadinata+No.+86+Sukabumi' },
  { key: 'campus.instagramAria', group: 'Campus', label: 'Label aksesibel Instagram', type: 'text', default: 'Instagram Resmi Baitani Sukabumi' },
  { key: 'campus.instagramHandle', group: 'Campus', label: 'Handle Instagram', type: 'text', default: '@gbibaitanisukabumi' },
  { key: 'campus.instagramUrl', group: 'Campus', label: 'URL Instagram', type: 'url', default: 'https://www.instagram.com/gbibaitanisukabumi/' },

  // ---- Acara activities carousel ----
  { key: 'acara.ariaLabel', group: 'Acara', label: 'Label aksesibel section', type: 'text', default: 'Dokumentasi Kegiatan & Pelayanan Misi' },
  { key: 'acara.eyebrow', group: 'Acara', label: 'Eyebrow', type: 'text', default: 'DOKUMENTASI PELAYANAN MISI & KEGIATAN' },
  { key: 'acara.title', group: 'Acara', label: 'Judul', type: 'text', default: 'Kegiatan & Misi Jemaat' },
  { key: 'acara.description', group: 'Acara', label: 'Deskripsi', type: 'longtext', default: 'Mewujudkan visi Gereja Misioner: Cinta Tuhan, Mengasihi Sesama, dan Menjangkau Dunia — dari kota Sukabumi hingga ke berbagai daerah nusantara.' },
  { key: 'acara.prevAria', group: 'Acara', label: 'Label sebelumnya', type: 'text', default: 'Kegiatan sebelumnya' },
  { key: 'acara.nextAria', group: 'Acara', label: 'Label berikutnya', type: 'text', default: 'Kegiatan berikutnya' },
  { key: 'acara.footerBrand', group: 'Acara', label: 'Merek footer kartu', type: 'text', default: 'GBI BAITANI SUKABUMI' },
  { key: 'acara.dotPrefix', group: 'Acara', label: 'Awalan label dot', type: 'text', default: 'Pindah ke slide' },
  { key: 'acara.slides', group: 'Acara', label: 'Slide kegiatan', type: 'items',
    itemFields: [
      { key: 'id', label: 'ID', type: 'text' },
      { key: 'badge', label: 'Badge', type: 'text' },
      { key: 'title', label: 'Judul', type: 'text' },
      { key: 'subtitle', label: 'Subjudul', type: 'text' },
      { key: 'location', label: 'Lokasi', type: 'text' },
      { key: 'dateBadge', label: 'Badge tanggal', type: 'text' },
      { key: 'description', label: 'Deskripsi', type: 'longtext' },
      { key: 'imageUrl', label: 'Gambar', type: 'image' },
      { key: 'altText', label: 'Alt gambar', type: 'text' },
    ],
    default: [
      { id: 'kebersamaan-jemaat', badge: 'PERAYAAN & PERSEKUTUAN JEMAAT', title: 'Kebersamaan Seluruh Warga Jemaat Baitani', subtitle: 'Gedung Gereja Baitani, Jl. R.E. Martadinata No. 86', location: 'Kota Sukabumi, Jawa Barat', dateBadge: 'Perayaan Gereja', description: 'Momen sukacita dan persekutuan hangat seluruh keluarga besar jemaat Baitani, dari anak-anak sekolah minggu, pemuda-pemudi, dewasa, hingga kaum lansia berkumpul di pelataran gereja dalam balutan warna sukacita.', imageUrl: '/images/acara/acara-hero.jpeg', altText: 'Foto bersama seluruh warga jemaat di depan gedung Gereja Baptis Baitani Sukabumi' },
      { id: 'mission-trip-lampung', badge: 'PELAYANAN MISI (MISSION TRIP)', title: 'Mission Trip Lampung: Menjangkau Sekolah Minggu & Remaja', subtitle: 'Pelayanan Lintas Pulau — Melintasi Selat Sunda', location: 'Lampung, Sumatera', dateBadge: '1–3 Mei', description: 'Tim pelayanan misi GBI Baitani menjangkau pos pelayanan di Lampung untuk membina adik-adik Sekolah Minggu dan persekutuan remaja, berlandaskan 1 Timotius 4:12 sebagai teladan dalam perkataan, tingkah laku, kasih, dan kesetiaan.', imageUrl: '/images/acara/mission-trip-1.jpeg', altText: 'Tim Mission Trip Lampung GBI Baitani Sukabumi di atas kapal penyeberangan laut' },
      { id: 'mission-trip-purwokerto', badge: 'PELAYANAN MISI (MISSION TRIP)', title: 'Mission Trip to Purwokerto: Pergi dan Jadilah Terang', subtitle: 'Gebyar Sekolah Minggu & Pembinaan Iman', location: 'Purwokerto, Jawa Tengah', dateBadge: '17–19 Juli', description: 'Perjalanan misi kasih jemaat ke Purwokerto dalam agenda Gebyar Sekolah Minggu dengan sub-tema "Pergi dan Jadilah Terang", memperlengkapi anak-anak dan jemaat lokal dengan firman Tuhan dan sukacita persekutuan.', imageUrl: '/images/acara/mission-trip-2.jpeg', altText: 'Tim Mission Trip Purwokerto GBI Baitani Sukabumi dengan spanduk kegiatan' },
      { id: 'cerdas-cermat-alkitab', badge: 'PEMBINAAN GENERASI & FIRMAN TUHAN', title: 'Lomba Cerdas Cermat Alkitab (Tingkat SMP & SMA)', subtitle: 'Mendidik Generasi Berakar Kuat Dalam Firman', location: 'Aula Gereja Baitani Sukabumi', dateBadge: 'Pembinaan Rutin', description: 'Wadah kompetisi edukatif yang mengasah kecintaan generasi muda pada isi Alkitab. Puluhan remaja dan anak berkumpul bersama para mentor untuk mendalami kebenaran firman Allah dengan penuh antusiasme.', imageUrl: '/images/acara/mission-trip-3.jpeg', altText: 'Peserta dan pembina Lomba Cerdas Cermat Alkitab tingkat SMP dan SMA di GBI Baitani' },
      { id: 'ibadah-syukur-63', badge: 'IBADAH RAYA & SYUKUR KELUARGA ALLAH', title: 'Ibadah Raya Syukur HUT ke-63 "Disciple Maker"', subtitle: 'Puji-Pujian & Penyembahan Bersama Seluruh Pelayan', location: 'Sanctuary GBI Baitani Sukabumi', dateBadge: '1 September', description: 'Ibadah ucapan syukur memperingati 63 tahun perjalanan iman GBI Baitani Sukabumi (1963–2026), dipimpin oleh Gembala Jemaat Pdt. Kristianto bersama tim pemuji, musisi, paduan suara, dan seluruh jemaat.', imageUrl: '/images/ibadah/ibadah-raya.jpeg', altText: 'Suasana panggung Ibadah Syukur HUT ke-63 GBI Baitani Sukabumi dengan puji-pujian' },
    ] },
  { key: 'connectIntent.eyebrow', group: 'ConnectIntent', label: 'Eyebrow', type: 'text', default: 'TERHUBUNG DENGAN KELUARGA ALLAH' },
  { key: 'connectIntent.title', group: 'ConnectIntent', label: 'Judul', type: 'text', default: 'Connect With Us' },
  { key: 'connectIntent.description', group: 'ConnectIntent', label: 'Deskripsi', type: 'longtext', default: 'Pilihlah salah satu kebutuhan Anda di bawah ini untuk melihat panduan resmi cara terhubung dan bersekutu bersama kami di Sukabumi.' },
  { key: 'connectIntent.growthCta', group: 'ConnectIntent', label: 'CTA pertumbuhan', type: 'text', default: 'PANDUAN JEMAAT BARU & 4 LANGKAH PERTUMBUHAN' },
  { key: 'connectIntent.growthHref', group: 'ConnectIntent', label: 'URL pertumbuhan', type: 'url', default: '/koneksi' },
  { key: 'connectIntent.cards', group: 'ConnectIntent', label: 'Kartu intent', type: 'items',
    itemFields: [
      { key: 'id', label: 'ID', type: 'text' },
      { key: 'title', label: 'Judul', type: 'text' },
      { key: 'description', label: 'Deskripsi', type: 'longtext' },
      { key: 'heading', label: 'Judul detail', type: 'text' },
      { key: 'summary', label: 'Ringkasan detail', type: 'longtext' },
      { key: 'steps', label: 'Langkah (satu per baris)', type: 'longtext' },
    ],
    default: [
      { id: 'new', title: 'Saya Jemaat Baru', description: 'Ingin berkenalan, mengenal gereja lebih dekat, atau menjadwalkan kunjungan ibadah.', heading: 'Kunjungan Ibadah & Perkenalan Jemaat Baru', summary: 'Kami menyambut setiap tamu dan keluarga baru dengan tangan terbuka dalam persekutuan kasih Kristus.', steps: 'Hadir langsung pada Ibadah Raya hari Minggu di gedung gereja: Jl. R.E. Martadinata No. 86, Sukabumi.\nTim penyambut jemaat (usher) siap membantu dan menyapa Anda seusai ibadah.\nBila ingin bertanya terlebih dahulu seputar jadwal atau tata ibadah, Anda dapat mengirim pesan melalui Instagram resmi gereja.' },
      { id: 'prayer', title: 'Permohonan Doa', description: 'Tim pendoa syafaat kami siap menopang pergumulan, kesembuhan, atau kebutuhan Anda.', heading: 'Dukungan Doa Syafaat & Penguatan Iman', summary: 'Tuhan mendengar setiap seruan hati. Kami rindu berdiri bersama Anda dalam doa dan permohonan.', steps: 'Sampaikan pokok doa atau permohonan kesembuhan secara pribadi melalui Direct Message (DM) Instagram resmi @gbibaitanisukabumi.\nAnda juga dapat didoakan langsung oleh hamba Tuhan dan tim doa sesudah Ibadah Raya di gereja.\nPokok doa dijaga kerahasiaannya dan hanya dibagikan kepada tim pendoa syafaat jemaat.' },
      { id: 'serve', title: 'Ingin Melayani', description: 'Rindu mempersembahkan talenta di tim musik, multimedia, anak, atau diakonia sosial.', heading: 'Kerinduan Melayani Sesama Dalam Kasih', summary: 'Setiap anggota tubuh Kristus diperlengkapi dengan karunia untuk membangun jemaat dan melayani sesama.', steps: 'Diskusikan talenta dan kerinduan pelayanan Anda bersama pengurus jemaat pada saat ibadah di gereja.\nBidang pelayanan meliputi: Sekolah Minggu (Anak), Pelayanan Pemuda, Musik & Pujian, Multimedia, Usher, dan Aksi Sosial Diakonia.\nHubungi kami melalui DM Instagram @gbibaitanisukabumi untuk koordinasi dengan koordinator bidang pelayanan.' },
      { id: 'counseling', title: 'Konseling Pastoral', description: 'Membutuhkan bimbingan rohani, konseling keluarga, atau konsultasi pastoral pribadi.', heading: 'Pendampingan Rohani & Konseling Pastoral', summary: 'Setiap musim kehidupan memiliki tantangannya. Kami rindu mendampingi Anda berakar dalam firman Tuhan.', steps: 'Konseling pastoral keluarga, bimbingan pranikah, dan pendampingan rohani dilayani secara tatap muka dengan hamba Tuhan/pembina jemaat.\nJadwalkan janji temu konseling dengan menghubungi sekretariat jemaat di gereja atau via pesan resmi Instagram.\nSeluruh percakapan konseling pastoral dijaga kerahasiaannya dengan penuh integritas rohani.' },
    ] },
  { key: 'connectIntent.commBadge', group: 'ConnectIntent', label: 'Badge komunikasi', type: 'text', default: 'PANDUAN KOMUNIKASI LANGSUNG & TRANSPARAN' },
  { key: 'connectIntent.channelsLabel', group: 'ConnectIntent', label: 'Label saluran', type: 'text', default: 'SALURAN RESMI GEREJA (TANPA PERANTARA FORMULIR SITUS)' },
  { key: 'connectIntent.instagramCta', group: 'ConnectIntent', label: 'CTA Instagram', type: 'text', default: 'HUBUNGI VIA INSTAGRAM RESMI (@GBIBAITANISUKABUMI)' },
  { key: 'connectIntent.instagramUrl', group: 'ConnectIntent', label: 'URL Instagram', type: 'url', default: 'https://www.instagram.com/gbibaitanisukabumi/' },
  { key: 'connectIntent.mapsCta', group: 'ConnectIntent', label: 'CTA Maps', type: 'text', default: 'LOKASI: JL. R.E. MARTADINATA NO. 86' },
  { key: 'connectIntent.mapsUrl', group: 'ConnectIntent', label: 'URL Maps', type: 'url', default: 'https://www.google.com/maps/search/?api=1&query=Jl.+R.E.+Martadinata+No.+86+Sukabumi' },
  { key: 'connectIntent.privacyTitle', group: 'ConnectIntent', label: 'Judul privasi', type: 'text', default: 'Keterbukaan Privasi & Layanan:' },
  { key: 'connectIntent.privacyBody', group: 'ConnectIntent', label: 'Isi privasi', type: 'longtext', default: 'Gereja Baptis Indonesia Baitani Sukabumi tidak menghimpun data pribadi melalui isian formulir web yang tidak terhubung ke backend. Seluruh komunikasi jemaat dilayani secara aman dan langsung melalui kunjungan tatap muka di gedung gereja atau pesan pribadi media sosial resmi.' },
];

export const SITE_FIELD_BY_KEY: Map<string, SiteField> = new Map(SITE_FIELDS.map((field) => [field.key, field]));
