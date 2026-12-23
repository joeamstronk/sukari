import { createContext, useContext, useEffect, useState } from 'react';
import { OrderStatus, ProductCategory } from '../types/market';

export type Language = 'id' | 'en';

interface Dict {
  // Meta & Nav
  docTitle: string;
  navMarket: string;
  navVendor: string;
  navRoutes: string;
  navOrders: string;
  navJournal: string;
  bag: string;

  // Utility Bar
  deliverTo: string;
  fastDispatch: string;
  syncStarterCatalog: string;
  syncingCatalog: string;
  signOut: string;
  signInGoogle: string;
  signedInFallback: string;

  // Hero & KPI
  heroKicker: string;
  heroTitle: string;
  heroSubtitle: string;
  shopHarvest: string;
  openVendorHub: string;
  trustFarms: string;
  trustStock: string;
  trustPayouts: string;
  heroCaption: string;
  kpiUnits: string;
  kpiFarms: string;
  kpiLowStock: string;
  kpiPayoutCycle: string;
  dailyCycle: string;

  // Storefront Catalog
  catalogTitle: string;
  itemsReady: (count: number, zone: string) => string;
  previewMode: string;
  syncedLive: string;
  searchPlaceholder: string;
  allLocalFarms: string;
  noMatchingItems: string;
  noMatchingHint: string;
  resetFilters: string;
  outOfStock: string;
  lowStockLeft: (qty: number) => string;
  stockLeft: (qty: number) => string;
  addBtn: string;
  soldOutBtn: string;
  partnerFarmsTitle: string;
  partnerFarmsSubtitle: string;
  inspectRoutes: string;
  ratingLabel: (val: string) => string;
  avgPrep: (min: number) => string;
  filterItems: string;
  categories: Record<'all' | ProductCategory, string>;

  // Cart Drawer
  yourBag: string;
  bagMeta: (skus: number, farms: number) => string;
  orderConfirmed: string;
  orderConfirmedHint: string;
  orderNumbers: string;
  zoneLabel: string;
  done: string;
  bagEmpty: string;
  bagEmptyHint: string;
  browseHarvest: string;
  deliveryZone: string;
  standardFee: (fee: string) => string;
  streetAddress: string;
  addressPlaceholder: string;
  paymentMethod: string;
  instantPay: string;
  card: string;
  cod: string;
  subtotal: string;
  expressDelivery: string;
  freeOver35: string;
  free: string;
  total: string;
  confirmingOrder: string;
  placeOrder: (total: string) => string;
  signInToCheckout: string;
  splitOrderHint: string;
  enterAddressError: string;
  placeOrderError: string;

  // Vendor Hub
  vendorKicker: string;
  vendorTitle: string;
  vendorSubtitle: string;
  signInManageFarm: string;
  addProduct: string;
  tabAnalytics: string;
  tabInventory: (count: number) => string;
  tabPayouts: (count: number) => string;
  kpiGrossRev: string;
  ordersLogged: (count: number) => string;
  kpiReadyPayout: string;
  unsettledOrders: (count: number) => string;
  kpiTotalPaid: string;
  schedulePrefix: string;
  kpiLowSkus: string;
  belowThreshold: string;
  revTrendTitle: string;
  revTrendSubtitle: string;
  invValueTitle: string;
  invValueSubtitle: string;
  liveStockBadge: string;
  restockQueueTitle: string;
  restockQueueSubtitle: string;
  openFullInventory: string;
  allStockHealthy: string;
  thProduct: string;
  thFarm: string;
  thStock: string;
  thThreshold: string;
  thAction: string;
  thSku: string;
  thCategory: string;
  thPrice: string;
  thLiveStock: string;
  thStatus: string;
  thControls: string;
  restockPlus25: string;
  addSkuTitle: string;
  cancel: string;
  productName: string;
  productNamePh: string;
  localFarm: string;
  priceUsd: string;
  unitSize: string;
  initialStock: string;
  lowAlert: string;
  harvestNote: string;
  description: string;
  descriptionPh: string;
  saving: string;
  publishStorefront: string;
  statusPaused: string;
  statusLow: string;
  statusInStock: string;
  pauseBtn: string;
  activateBtn: string;
  instantSettlement: string;
  runAutoPayout: string;
  selectFarmAccount: string;
  eligibleOrders: string;
  grossSubtotal: string;
  platformFee: string;
  netTransfer: string;
  settlingPayout: string;
  noUnsettled: string;
  settleNow: (amt: string) => string;
  signInPayoutHint: string;
  autoScheduleTitle: string;
  payoutCadence: string;
  cadenceLabels: { daily: string; weekly: string; biweekly: string };
  bankLast4Label: string;
  enableAutoSweeps: string;
  saveSchedule: string;
  payoutLedgerTitle: string;
  payoutLedgerSubtitle: string;
  exportCsv: string;
  noPayoutsTitle: string;
  noPayoutsHint: string;
  thReference: string;
  thOrders: string;
  thNetTransfer: string;
  payoutStatus: { processing: string; scheduled: string; paid: string };

  // Routes
  routesKicker: string;
  routesTitle: string;
  routesSubtitle: string;
  viewBaseline: string;
  apply2Opt: string;
  simulateRun: string;
  dispatchRoute: string;
  savingRoute: string;
  optDistance: string;
  baselineLabel: string;
  distanceSaved: string;
  shorterRoute: (pct: number) => string;
  estCycle: string;
  co2Avoided: string;
  perBatchRun: string;
  legendOptimized: string;
  legendBaseline: string;
  legendHub: string;
  legendFarm: string;
  peakTrafficZone: string;
  dispatchParams: string;
  prioritizeExpress: string;
  avoidTraffic: string;
  overlayBaseline: string;
  stopSequence: (count: number) => string;
  routeHistoryTitle: string;
  thVehicle: string;
  thStops: string;
  thOptKm: string;
  thSavedKm: string;

  // Orders
  ordersKicker: string;
  ordersTitle: string;
  ordersSubtitle: string;
  continueShopping: string;
  signInOrdersTitle: string;
  signInOrdersHint: string;
  noOrdersTitle: string;
  noOrdersHint: string;
  farmerPaidOut: string;
  payoutPending: string;
  markAs: (label: string) => string;
  orderStatuses: Record<OrderStatus, string>;

  // Journal / Blog & Info
  journalKicker: string;
  journalTitle: string;
  journalSubtitle: string;
  openSourceFolder: string;
  connectDriveTitle: string;
  connectDriveHint: string;
  driveFolderLabel: string;
  syncFolderBtn: string;
  importingBtn: string;
  reconnectGoogle: string;
  searchPagesPlaceholder: string;
  noImportedTitle: string;
  readyImportTitle: string;
  noImportedHint: string;
  readyImportHint: string;
  noMatchingPages: string;
  clearSearchHint: string;
  resetFilter: string;
  openInDrive: string;
  minRead: (min: number) => string;
  sectionLabel: string;
  removePage: string;
  viewOriginalDrive: string;
  csvRenderedHint: string;
  confirmRemoveTitle: string;
  confirmRemoveBody: (title: string) => string;
  articleKinds: { all: string; blog: string; info: string; data: string; file: string };
  noTableRows: string;

  // Footer
  footerTagline: string;
}

const ID_DICT: Dict = {
  docTitle: 'Sukari — Pasar Belanja Segar dari Petani Lokal',
  navMarket: 'Pasar',
  navVendor: 'Hub Petani',
  navRoutes: 'Rute',
  navOrders: 'Pesanan',
  navJournal: 'Jurnal',
  bag: 'Tas',

  deliverTo: 'Kirim ke',
  fastDispatch: 'Pengiriman dingin 15 menit',
  syncStarterCatalog: 'Sinkronkan Katalog Awal',
  syncingCatalog: 'Menyinkronkan...',
  signOut: 'Keluar',
  signInGoogle: 'Masuk dengan Google',
  signedInFallback: 'Sudah masuk',

  heroKicker: 'Pasar bahan pangan segar langsung dari petani',
  heroTitle: 'Panen segar dari petani lokal, tiba cepat di rumah Anda.',
  heroSubtitle:
    'Belanja stok real-time langsung dari kebun sekitar. Setiap pesanan otomatis terhubung ke optimasi rute pengiriman dan pencairan dana petani.',
  shopHarvest: 'Belanja Panen',
  openVendorHub: 'Buka Hub Petani',
  trustFarms: 'Petani lokal terverifikasi',
  trustStock: 'Pantauan stok real-time',
  trustPayouts: 'Pencairan otomatis harian',
  heroCaption: 'Panen pagi tiba · Pengiriman micro-hub berpendingin',
  kpiUnits: 'Unit stok tersedia',
  kpiFarms: 'Petani mitra lokal',
  kpiLowStock: 'Stok menipis',
  kpiPayoutCycle: 'Siklus pencairan dana',
  dailyCycle: 'Harian / 24 jam',

  catalogTitle: 'Belanja Panen Hari Ini',
  itemsReady: (count, zone) => `${count} produk siap kirim ekspres ke ${zone}`,
  previewMode: 'Katalog pratinjau',
  syncedLive: 'Tersinkron stok langsung',
  searchPlaceholder: 'Cari sayur, petani, susu...',
  allLocalFarms: 'Semua Petani Lokal',
  noMatchingItems: 'Tidak ada produk yang cocok',
  noMatchingHint: 'Coba hapus kata kunci pencarian atau pilih petani lain.',
  resetFilters: 'Reset Filter',
  outOfStock: 'Habis',
  lowStockLeft: (qty) => `Menipis · sisa ${qty}`,
  stockLeft: (qty) => `Sisa ${qty}`,
  addBtn: 'Tambah',
  soldOutBtn: 'Habis',
  partnerFarmsTitle: 'Mitra Petani & Produsen',
  partnerFarmsSubtitle: 'Pasokan langsung menjaga kesegaran rak dan mencairkan pendapatan petani otomatis.',
  inspectRoutes: 'Lihat Rute Pengiriman',
  ratingLabel: (val) => `rating ${val}`,
  avgPrep: (min) => `Rata-rata ${min} mnt siap`,
  filterItems: 'Lihat produk',
  categories: {
    all: 'Semua Panen',
    produce: 'Sayuran',
    fruits: 'Buah',
    dairy: 'Susu & Telur',
    bakery: 'Roti & Dapur',
    protein: 'Protein',
  },

  yourBag: 'Tas Belanja Anda',
  bagMeta: (skus, farms) => `${skus} produk · ${farms} petani`,
  orderConfirmed: 'Pesanan Dikonfirmasi',
  orderConfirmedHint: 'Stok langsung diperbarui dan lokasi Anda sudah masuk antrean optimasi rute.',
  orderNumbers: 'Nomor pesanan',
  zoneLabel: 'Zona',
  done: 'Selesai',
  bagEmpty: 'Tas belanja kosong',
  bagEmptyHint: 'Tambahkan sayur, buah, susu, roti, atau protein segar dari katalog panen.',
  browseHarvest: 'Jelajahi Panen',
  deliveryZone: 'Zona pengiriman',
  standardFee: (fee) => `standar $${fee}`,
  streetAddress: 'Alamat lengkap',
  addressPlaceholder: 'Jalan, nomor rumah, blok',
  paymentMethod: 'Metode pembayaran',
  instantPay: 'Bayar Instan',
  card: 'Kartu',
  cod: 'COD',
  subtotal: 'Subtotal',
  expressDelivery: 'Ongkir ekspres',
  freeOver35: '(gratis di atas $35)',
  free: 'Gratis',
  total: 'Total',
  confirmingOrder: 'Mengonfirmasi...',
  placeOrder: (total) => `Buat Pesanan · $${total}`,
  signInToCheckout: 'Masuk dengan Google untuk Checkout',
  splitOrderHint: 'Pesanan otomatis dipisah per petani agar pencairan dana akurat.',
  enterAddressError: 'Masukkan alamat lengkap pengiriman terlebih dahulu.',
  placeOrderError: 'Gagal membuat pesanan. Silakan coba lagi.',

  vendorKicker: 'Operasional petani lokal',
  vendorTitle: 'Hub Petani',
  vendorSubtitle: 'Kontrol stok real-time, analitik penjualan, dan pencairan dana otomatis.',
  signInManageFarm: 'Masuk untuk Kelola Toko',
  addProduct: 'Tambah Produk',
  tabAnalytics: 'Ringkasan Analitik',
  tabInventory: (count) => `Stok Langsung (${count})`,
  tabPayouts: (count) => `Pencairan Otomatis (${count})`,
  kpiGrossRev: 'Pendapatan kotor pesanan',
  ordersLogged: (count) => `${count} pesanan tercatat`,
  kpiReadyPayout: 'Siap dicairkan',
  unsettledOrders: (count) => `${count} pesanan belum cair`,
  kpiTotalPaid: 'Total sudah dibayar',
  schedulePrefix: 'Jadwal',
  kpiLowSkus: 'SKU stok menipis',
  belowThreshold: 'Di bawah batas restok',
  revTrendTitle: 'Tren Pendapatan 7 Hari',
  revTrendSubtitle: 'Pesanan hari ini dibandingkan tolok ukur harian ($)',
  invValueTitle: 'Nilai Stok per Kategori',
  invValueSubtitle: 'Nilai jual stok tersedia saat ini ($)',
  liveStockBadge: 'Stok langsung',
  restockQueueTitle: 'Antrean Restok Prioritas',
  restockQueueSubtitle: 'Produk pada atau di bawah batas minimum',
  openFullInventory: 'Buka semua stok',
  allStockHealthy: 'Semua produk aktif memiliki stok yang aman di atas batas minimum.',
  thProduct: 'Produk',
  thFarm: 'Petani',
  thStock: 'Stok',
  thThreshold: 'Batas',
  thAction: 'Aksi',
  thSku: 'Produk',
  thCategory: 'Kategori',
  thPrice: 'Harga',
  thLiveStock: 'Stok Langsung',
  thStatus: 'Status',
  thControls: 'Kontrol',
  restockPlus25: 'Restok +25',
  addSkuTitle: 'Tambah Produk Baru',
  cancel: 'Batal',
  productName: 'Nama produk',
  productNamePh: 'cth. Kale Merah Organik',
  localFarm: 'Petani lokal',
  priceUsd: 'Harga (USD)',
  unitSize: 'Ukuran / satuan',
  initialStock: 'Stok awal',
  lowAlert: 'Batas menipis',
  harvestNote: 'Catatan panen',
  description: 'Deskripsi',
  descriptionPh: 'Catatan singkat untuk pembeli',
  saving: 'Menyimpan...',
  publishStorefront: 'Tayangkan ke Pasar',
  statusPaused: 'Dijeda',
  statusLow: 'Menipis',
  statusInStock: 'Tersedia',
  pauseBtn: 'Jeda',
  activateBtn: 'Aktifkan',
  instantSettlement: 'Sistem pencairan instan',
  runAutoPayout: 'Jalankan Pencairan Otomatis',
  selectFarmAccount: 'Pilih akun petani',
  eligibleOrders: 'Pesanan memenuhi syarat',
  grossSubtotal: 'Subtotal kotor',
  platformFee: 'Biaya platform (4,5%)',
  netTransfer: 'Transfer bersih',
  settlingPayout: 'Memproses Pencairan...',
  noUnsettled: 'Belum Ada Pesanan Tertunda',
  settleNow: (amt) => `Cairkan $${amt} Sekarang`,
  signInPayoutHint: 'Masuk dengan Google dan buat pesanan untuk menguji pencairan otomatis.',
  autoScheduleTitle: 'Jadwal Otomatis',
  payoutCadence: 'Frekuensi pencairan',
  cadenceLabels: { daily: 'Harian', weekly: 'Mingguan', biweekly: '2 Mingguan' },
  bankLast4Label: '4 digit terakhir rekening bank',
  enableAutoSweeps: 'Aktifkan pencairan otomatis berkala',
  saveSchedule: 'Simpan Jadwal',
  payoutLedgerTitle: 'Riwayat Pencairan',
  payoutLedgerSubtitle: 'Transfer selesai & terjadwal ke petani lokal',
  exportCsv: 'Ekspor CSV',
  noPayoutsTitle: 'Belum ada pencairan tercatat',
  noPayoutsHint: 'Buat pesanan dari halaman Pasar, lalu kembali ke sini untuk mencairkan dana petani.',
  thReference: 'Referensi',
  thOrders: 'Pesanan',
  thNetTransfer: 'Transfer Bersih',
  payoutStatus: { processing: 'Diproses', scheduled: 'Terjadwal', paid: 'Dibayar' },

  routesKicker: 'Distribusi rantai dingin jarak dekat',
  routesTitle: 'Optimasi Rute Pengiriman',
  routesSubtitle: 'Algoritma Nearest-Neighbor dan penyempurnaan 2-Opt TSP lintas zona kota.',
  viewBaseline: 'Lihat Rute Awal',
  apply2Opt: 'Terapkan Optimasi 2-Opt',
  simulateRun: 'Simulasi Kurir',
  dispatchRoute: 'Kirim Rute',
  savingRoute: 'Menyimpan...',
  optDistance: 'Jarak teroptimasi',
  baselineLabel: 'Rute awal',
  distanceSaved: 'Jarak dihemat',
  shorterRoute: (pct) => `${pct}% lebih singkat`,
  estCycle: 'Estimasi waktu',
  co2Avoided: 'CO₂ dihindari',
  perBatchRun: 'Per perjalanan',
  legendOptimized: 'Teroptimasi',
  legendBaseline: 'Awal',
  legendHub: 'Micro-Hub',
  legendFarm: 'Petani',
  peakTrafficZone: 'Zona padat lalu lintas',
  dispatchParams: 'Parameter Pengiriman',
  prioritizeExpress: 'Prioritaskan pesanan ekspres / Bayar Instan',
  avoidTraffic: 'Hindari koridor macet pusat kota',
  overlayBaseline: 'Tampilkan garis rute awal',
  stopSequence: (count) => `Urutan Titik Antar (${count})`,
  routeHistoryTitle: 'Riwayat Rute Terkirim',
  thVehicle: 'Armada',
  thStops: 'Titik',
  thOptKm: 'Jarak Optimasi (km)',
  thSavedKm: 'Hemat (km)',

  ordersKicker: 'Pelacakan pemenuhan pesanan',
  ordersTitle: 'Pesanan',
  ordersSubtitle: 'Pantau status pengiriman dingin, titik antar, dan kesiapan pencairan petani.',
  continueShopping: 'Lanjut Belanja',
  signInOrdersTitle: 'Masuk untuk melihat pesanan',
  signInOrdersHint: 'Pesanan dan pembaruan pengiriman tersimpan aman di akun Anda.',
  noOrdersTitle: 'Belum ada pesanan',
  noOrdersHint: 'Pesan bahan segar dari halaman Pasar untuk melihat pelacakan langsung dan pencairan dana.',
  farmerPaidOut: 'Petani sudah dibayar',
  payoutPending: 'Menunggu pencairan',
  markAs: (label) => `Tandai ${label}`,
  orderStatuses: {
    placed: 'Diterima',
    packed: 'Dikemas',
    out_for_delivery: 'Dikirim',
    delivered: 'Terkirim',
    cancelled: 'Dibatalkan',
  },

  journalKicker: 'Jurnal Sukari & pusat informasi',
  journalTitle: 'Blog & Halaman Info',
  journalSubtitle: 'Artikel, panduan, kebijakan, dan sumber daya yang disinkronkan dari Google Drive.',
  openSourceFolder: 'Buka Folder Google Drive',
  connectDriveTitle: 'Hubungkan Google Drive untuk mengimpor isi folder',
  connectDriveHint:
    'Masuk dengan Google untuk membaca dokumen, spreadsheet, slide, dan panduan dari folder Drive Anda lalu menayangkannya sebagai halaman Blog & Info Sukari.',
  driveFolderLabel: 'URL atau ID folder Google Drive',
  syncFolderBtn: 'Sinkronkan Isi Folder',
  importingBtn: 'Mengimpor...',
  reconnectGoogle: 'Hubungkan Ulang Google',
  searchPagesPlaceholder: 'Cari halaman...',
  noImportedTitle: 'Belum ada halaman terimpor',
  readyImportTitle: 'Siap mengimpor folder Drive Anda',
  noImportedHint:
    'Klik "Sinkronkan Isi Folder" di atas untuk membaca dokumen, panduan, tabel, dan file dari Google Drive Anda.',
  readyImportHint:
    'Hubungkan Google Drive di atas dengan tombol Masuk dengan Google untuk memuat seluruh konten ke Blog & Info.',
  noMatchingPages: 'Tidak ada halaman yang cocok',
  clearSearchHint: 'Hapus kata kunci pencarian untuk melihat semua halaman.',
  resetFilter: 'Reset Filter',
  openInDrive: 'Buka di Drive',
  minRead: (min) => `${min} mnt baca`,
  sectionLabel: 'Bagian:',
  removePage: 'Hapus Halaman',
  viewOriginalDrive: 'Lihat Asli di Google Drive',
  csvRenderedHint: 'Ditampilkan dari ekspor CSV spreadsheet',
  confirmRemoveTitle: 'Hapus halaman ini?',
  confirmRemoveBody: (title) =>
    `Ini akan menghapus "${title}" dari halaman Blog & Info Sukari. File asli di Google Drive tidak akan diubah atau dihapus.`,
  articleKinds: {
    all: 'Semua Halaman',
    blog: 'Blog',
    info: 'Info & Panduan',
    data: 'Tabel & Data',
    file: 'File & Media',
  },
  noTableRows: 'Tidak ada baris data pada spreadsheet ini.',

  footerTagline: 'Belanja segar langsung dari petani, stok real-time & pencairan otomatis',
};

const EN_DICT: Dict = {
  docTitle: 'Sukari — Farm-Direct Grocery Marketplace',
  navMarket: 'Market',
  navVendor: 'Vendor Hub',
  navRoutes: 'Routes',
  navOrders: 'Orders',
  navJournal: 'Journal',
  bag: 'Bag',

  deliverTo: 'Deliver to',
  fastDispatch: '15-min cold-chain dispatch',
  syncStarterCatalog: 'Sync Starter Catalog to DB',
  syncingCatalog: 'Syncing Catalog...',
  signOut: 'Sign out',
  signInGoogle: 'Sign in with Google',
  signedInFallback: 'Signed in',

  heroKicker: 'Farm-direct quick grocery marketplace',
  heroTitle: 'Fresh harvest from local farms, at your door fast.',
  heroSubtitle:
    'Shop live-tracked inventory directly from neighborhood growers. Every order feeds optimized delivery routes and automated farmer payouts.',
  shopHarvest: 'Shop Harvest',
  openVendorHub: 'Open Vendor Hub',
  trustFarms: 'Verified local farms',
  trustStock: 'Live stock counts',
  trustPayouts: 'Daily automated payouts',
  heroCaption: 'Morning harvest arrivals · Chilled micro-hub dispatch',
  kpiUnits: 'Live inventory units',
  kpiFarms: 'Partner local farms',
  kpiLowStock: 'Low-stock alerts',
  kpiPayoutCycle: 'Farmer payout cycle',
  dailyCycle: 'Daily / 24h',

  catalogTitle: "Shop Today's Harvest",
  itemsReady: (count, zone) => `${count} items ready for express dispatch to ${zone}`,
  previewMode: 'Preview catalog',
  syncedLive: 'Synced with live inventory',
  searchPlaceholder: 'Search produce, farm, milk...',
  allLocalFarms: 'All Local Farms',
  noMatchingItems: 'No matching harvest items',
  noMatchingHint: 'Try clearing your search term or selecting a different farm.',
  resetFilters: 'Reset Filters',
  outOfStock: 'Out of stock',
  lowStockLeft: (qty) => `Low · ${qty} left`,
  stockLeft: (qty) => `${qty} left`,
  addBtn: 'Add',
  soldOutBtn: 'Sold Out',
  partnerFarmsTitle: 'Partner Farms & Producers',
  partnerFarmsSubtitle: 'Direct sourcing keeps shelves fresher and settles earnings automatically.',
  inspectRoutes: 'Inspect Delivery Routes',
  ratingLabel: (val) => `${val} rating`,
  avgPrep: (min) => `Avg. ${min} min prep`,
  filterItems: 'Filter items',
  categories: {
    all: 'All Harvest',
    produce: 'Produce',
    fruits: 'Fruits',
    dairy: 'Dairy & Eggs',
    bakery: 'Bakery & Pantry',
    protein: 'Protein',
  },

  yourBag: 'Your Bag',
  bagMeta: (skus, farms) => `${skus} ${skus === 1 ? 'SKU' : 'SKUs'} · ${farms} ${farms === 1 ? 'farm' : 'farms'}`,
  orderConfirmed: 'Order Confirmed',
  orderConfirmedHint: 'Stock has been updated live and your drop-off stop is queued for route optimization.',
  orderNumbers: 'Order numbers',
  zoneLabel: 'Zone',
  done: 'Done',
  bagEmpty: 'Your bag is empty',
  bagEmptyHint: 'Add farm-fresh produce, dairy, bakery, or proteins from the harvest catalog.',
  browseHarvest: 'Browse Harvest',
  deliveryZone: 'Delivery zone',
  standardFee: (fee) => `$${fee} standard`,
  streetAddress: 'Street address',
  addressPlaceholder: 'Street, building, unit',
  paymentMethod: 'Payment method',
  instantPay: 'Instant Pay',
  card: 'Card',
  cod: 'COD',
  subtotal: 'Subtotal',
  expressDelivery: 'Express delivery',
  freeOver35: '(free over $35)',
  free: 'Free',
  total: 'Total',
  confirmingOrder: 'Confirming Order...',
  placeOrder: (total) => `Place Order · $${total}`,
  signInToCheckout: 'Sign in with Google to Checkout',
  splitOrderHint: 'Orders split automatically per farm for accurate farmer payouts.',
  enterAddressError: 'Please enter a delivery street address.',
  placeOrderError: 'Unable to place order. Please try again.',

  vendorKicker: 'Local farmer operations',
  vendorTitle: 'Vendor Hub',
  vendorSubtitle: 'Real-time stock control, sales analytics, and automated farmer payouts.',
  signInManageFarm: 'Sign in to Manage Farm',
  addProduct: 'Add Product',
  tabAnalytics: 'Analytics Overview',
  tabInventory: (count) => `Live Inventory (${count})`,
  tabPayouts: (count) => `Automated Payouts (${count})`,
  kpiGrossRev: 'Gross order revenue',
  ordersLogged: (count) => `${count} farm orders logged`,
  kpiReadyPayout: 'Ready for payout',
  unsettledOrders: (count) => `${count} unsettled orders`,
  kpiTotalPaid: 'Total paid out',
  schedulePrefix: 'Schedule',
  kpiLowSkus: 'Low-stock SKUs',
  belowThreshold: 'Below reorder threshold',
  revTrendTitle: '7-Day Farm Revenue Trend',
  revTrendSubtitle: 'Live today orders overlayed with recent daily benchmark ($)',
  invValueTitle: 'Inventory Value by Category',
  invValueSubtitle: 'Current on-hand retail value ($)',
  liveStockBadge: 'Live stock',
  restockQueueTitle: 'Priority Restock Queue',
  restockQueueSubtitle: 'Items at or below reorder threshold',
  openFullInventory: 'Open full inventory',
  allStockHealthy: 'All active farm SKUs are comfortably stocked above their threshold.',
  thProduct: 'Product',
  thFarm: 'Farm',
  thStock: 'Stock',
  thThreshold: 'Threshold',
  thAction: 'Action',
  thSku: 'SKU',
  thCategory: 'Category',
  thPrice: 'Price',
  thLiveStock: 'Live Stock',
  thStatus: 'Status',
  thControls: 'Controls',
  restockPlus25: 'Restock +25',
  addSkuTitle: 'Add Grocery SKU',
  cancel: 'Cancel',
  productName: 'Product name',
  productNamePh: 'e.g. Organic Red Kale',
  localFarm: 'Local farm',
  priceUsd: 'Price (USD)',
  unitSize: 'Unit size',
  initialStock: 'Initial stock',
  lowAlert: 'Low alert',
  harvestNote: 'Harvest note',
  description: 'Description',
  descriptionPh: 'Short farm note for buyers',
  saving: 'Saving...',
  publishStorefront: 'Publish to Storefront',
  statusPaused: 'Paused',
  statusLow: 'Low stock',
  statusInStock: 'In stock',
  pauseBtn: 'Pause',
  activateBtn: 'Activate',
  instantSettlement: 'Instant settlement engine',
  runAutoPayout: 'Run Automated Payout',
  selectFarmAccount: 'Select farm account',
  eligibleOrders: 'Eligible orders',
  grossSubtotal: 'Gross subtotal',
  platformFee: 'Platform fee (4.5%)',
  netTransfer: 'Net transfer',
  settlingPayout: 'Settling Payout...',
  noUnsettled: 'No Unsettled Orders Yet',
  settleNow: (amt) => `Settle $${amt} Now`,
  signInPayoutHint: 'Sign in with Google and place an order to trigger live payout settlement.',
  autoScheduleTitle: 'Automation Schedule',
  payoutCadence: 'Payout cadence',
  cadenceLabels: { daily: 'Daily', weekly: 'Weekly', biweekly: 'Biweekly' },
  bankLast4Label: 'Bank account last 4 digits',
  enableAutoSweeps: 'Enable automatic settlement sweeps',
  saveSchedule: 'Save Schedule',
  payoutLedgerTitle: 'Payout Ledger',
  payoutLedgerSubtitle: 'Settled & scheduled transfers to local farms',
  exportCsv: 'Export CSV',
  noPayoutsTitle: 'No payouts recorded yet',
  noPayoutsHint: 'Place a grocery order from the storefront, then return here to run an automated settlement payout.',
  thReference: 'Reference',
  thOrders: 'Orders',
  thNetTransfer: 'Net Transfer',
  payoutStatus: { processing: 'Processing', scheduled: 'Scheduled', paid: 'Paid' },

  routesKicker: 'Last-mile cold-chain dispatch',
  routesTitle: 'Delivery Route Optimization',
  routesSubtitle: 'Nearest-Neighbor construction with 2-Opt TSP refinement across metro delivery zones.',
  viewBaseline: 'View Unoptimized Baseline',
  apply2Opt: 'Apply 2-Opt Optimization',
  simulateRun: 'Simulate Run',
  dispatchRoute: 'Dispatch Route',
  savingRoute: 'Saving...',
  optDistance: 'Optimized distance',
  baselineLabel: 'Baseline',
  distanceSaved: 'Distance saved',
  shorterRoute: (pct) => `${pct}% shorter route`,
  estCycle: 'Estimated cycle',
  co2Avoided: 'CO₂ avoided',
  perBatchRun: 'Per batch run',
  legendOptimized: 'Optimized',
  legendBaseline: 'Baseline',
  legendHub: 'Micro-Hub',
  legendFarm: 'Local Farm',
  peakTrafficZone: 'Peak traffic zone',
  dispatchParams: 'Dispatch Parameters',
  prioritizeExpress: 'Prioritize express / Instant Pay orders',
  avoidTraffic: 'Penalize central peak-traffic corridor',
  overlayBaseline: 'Overlay unoptimized baseline path',
  stopSequence: (count) => `Stop Sequence (${count})`,
  routeHistoryTitle: 'Dispatched Route History',
  thVehicle: 'Vehicle',
  thStops: 'Stops',
  thOptKm: 'Optimized km',
  thSavedKm: 'Saved km',

  ordersKicker: 'Fulfillment tracking',
  ordersTitle: 'Orders',
  ordersSubtitle: 'Track live cold-chain status, assigned stops, and farmer payout readiness.',
  continueShopping: 'Continue Shopping',
  signInOrdersTitle: 'Sign in to view your orders',
  signInOrdersHint: 'Your orders and farm fulfillment updates are securely tied to your account.',
  noOrdersTitle: 'No orders placed yet',
  noOrdersHint: 'Place your first grocery order from the Sukari harvest catalog to see live tracking and payouts in action.',
  farmerPaidOut: 'Farmer paid out',
  payoutPending: 'Payout pending',
  markAs: (label) => `Mark ${label}`,
  orderStatuses: {
    placed: 'Placed',
    packed: 'Packed',
    out_for_delivery: 'Out for Delivery',
    delivered: 'Delivered',
    cancelled: 'Cancelled',
  },

  journalKicker: 'Sukari journal & help center',
  journalTitle: 'Blog & Info Pages',
  journalSubtitle: 'Stories, guides, policies, and farm resources synced directly from Google Drive.',
  openSourceFolder: 'Open Source Drive Folder',
  connectDriveTitle: 'Connect Google Drive to import folder content',
  connectDriveHint:
    "Sign in with Google to read documents, spreadsheets, slides, and guides from your linked Drive folder and publish them into Sukari's Blog & Info pages.",
  driveFolderLabel: 'Google Drive folder URL or ID',
  syncFolderBtn: 'Sync Folder Content',
  importingBtn: 'Importing...',
  reconnectGoogle: 'Reconnect Google',
  searchPagesPlaceholder: 'Search pages...',
  noImportedTitle: 'No imported pages yet',
  readyImportTitle: 'Ready to import your Drive folder',
  noImportedHint:
    'Click "Sync Folder Content" above to read every document, guide, spreadsheet, and file from your Google Drive folder and publish them here.',
  readyImportHint:
    'Connect Google Drive above using the Sign in with Google button to load your documents into Sukari Blog & Info pages.',
  noMatchingPages: 'No matching pages',
  clearSearchHint: 'Clear your search filter to view all imported pages.',
  resetFilter: 'Reset Filter',
  openInDrive: 'Open in Drive',
  minRead: (min) => `${min} min read`,
  sectionLabel: 'Section:',
  removePage: 'Remove Page',
  viewOriginalDrive: 'View Original in Google Drive',
  csvRenderedHint: 'Rendered from spreadsheet CSV export',
  confirmRemoveTitle: 'Remove this page?',
  confirmRemoveBody: (title) =>
    `This removes "${title}" from Sukari's Blog & Info pages. The original file in Google Drive will not be modified or deleted.`,
  articleKinds: {
    all: 'All Pages',
    blog: 'Blog',
    info: 'Info & Guides',
    data: 'Tables & Data',
    file: 'Files & Media',
  },
  noTableRows: 'No table rows found in this spreadsheet.',

  footerTagline: 'Farm-direct groceries, live stock & automated payouts',
};

const DICTS: Record<Language, Dict> = { id: ID_DICT, en: EN_DICT };
const STORAGE_KEY = 'sukari_lang';

interface LanguageContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  t: Dict;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'id',
  setLang: () => undefined,
  t: ID_DICT,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'id' || saved === 'en') return saved;
    } catch {
      // Ignore storage access errors
    }
    return 'id';
  });

  const setLang = (next: Language) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage access errors
    }
  };

  const t = DICTS[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = t.docTitle;
  }, [lang, t.docTitle]);

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
