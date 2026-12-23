export type JournalMediaType = 'photo' | 'video';

export interface JournalMediaItem {
  id: string;
  type: JournalMediaType;
  src: string;
  posterUrl?: string;
  duration?: string;
  resolution?: string;
  dateId: string;
  dateEn: string;
  titleId: string;
  titleEn: string;
  captionId: string;
  captionEn: string;
  topicId: string;
  topicEn: string;
}

export const JOURNAL_MEDIA: JournalMediaItem[] = [
  {
    id: 'vid_panen_fdkj',
    type: 'video',
    src: '/src/assets/journal/sukari_video_01.mp4',
    posterUrl: '/src/assets/journal/sukari_video_01_poster.jpg',
    duration: '2:45',
    resolution: '848×566',
    dateId: '18 Des 2026',
    dateEn: 'Dec 18, 2026',
    titleId: 'Panen Hortikultura FDKJ',
    titleEn: 'FDKJ Horticulture Harvest',
    captionId:
      'Liputan udara dan lapangan saat petani mitra dan tim komunitas memanen hasil kebun hortikultura segar di pagi hari.',
    captionEn:
      'Aerial and ground footage of partner farmers and the community team harvesting fresh horticulture crops in the morning.',
    topicId: 'Panen',
    topicEn: 'Harvest',
  },
  {
    id: 'vid_suburnya_kebun',
    type: 'video',
    src: '/src/assets/journal/sukari_video_03.mp4',
    posterUrl: '/src/assets/journal/sukari_video_03_poster.jpg',
    duration: '2:22',
    resolution: '478×850',
    dateId: '18 Des 2026',
    dateEn: 'Dec 18, 2026',
    titleId: 'Suburnya Kebun Kami',
    titleEn: 'Our Thriving Farm',
    captionId:
      'Momen panen langsung dari kebun menampilkan karung-karung mentimun hijau segar yang baru dipetik dan siap disortir.',
    captionEn:
      'Behind-the-scenes harvest footage showcasing freshly picked sacks of crisp green cucumbers ready for sorting.',
    topicId: 'Panen',
    topicEn: 'Harvest',
  },
  {
    id: 'photo_tim_kebun',
    type: 'photo',
    src: '/src/assets/journal/sukari_photo_01.jpg',
    dateId: '18 Des 2026',
    dateEn: 'Dec 18, 2026',
    titleId: 'Kebersamaan Tim & Petani di Kebun',
    titleEn: 'Farmers & Community in the Field',
    captionId:
      'Potret bersama para petani lokal dan mitra komunitas di tengah hamparan bedengan sayur yang siap dirawat dan dipanen.',
    captionEn:
      'Group portrait of local farmers and community partners standing between thriving vegetable rows.',
    topicId: 'Komunitas',
    topicEn: 'Community',
  },
  {
    id: 'photo_muatan_panen',
    type: 'photo',
    src: '/src/assets/journal/sukari_photo_10.jpg',
    dateId: '18 Des 2026',
    dateEn: 'Dec 18, 2026',
    titleId: 'Muatan Panen Siap Kirim',
    titleEn: 'Harvest Truck Ready for Dispatch',
    captionId:
      'Armada pikap yang penuh dengan karung mentimun segar hasil panen hari ini, siap diangkut menuju titik distribusi pasar.',
    captionEn:
      'Pickup truck loaded high with mesh sacks of freshly harvested cucumbers ready for market delivery.',
    topicId: 'Distribusi',
    topicEn: 'Dispatch',
  },
  {
    id: 'photo_mentimun_bunga',
    type: 'photo',
    src: '/src/assets/journal/sukari_photo_09.jpg',
    dateId: '18 Des 2026',
    dateEn: 'Dec 18, 2026',
    titleId: 'Mentimun Segar & Bunga Kuning',
    titleEn: 'Fresh Cucumbers in Blossom',
    captionId:
      'Tampilan dekat buah mentimun hijau segar yang tumbuh beriringan dengan bunga kuning cerah di atas mulsa perak hitam.',
    captionEn:
      'Close-up of fresh green cucumbers growing alongside bright yellow blossoms over silver-black mulch beds.',
    topicId: 'Budidaya',
    topicEn: 'Cultivation',
  },
  {
    id: 'photo_bawang_merah_1',
    type: 'photo',
    src: '/src/assets/journal/sukari_photo_05.jpg',
    dateId: '18 Des 2026',
    dateEn: 'Dec 18, 2026',
    titleId: 'Panen Bawang Merah Segar',
    titleEn: 'Freshly Harvested Shallots',
    captionId:
      'Barisan ikatan bawang merah yang baru dicabut di tepi saluran irigasi lahan sebelum masuk tahap penjemuran.',
    captionEn:
      'Freshly lifted bundles of red shallots arranged along the field irrigation trench before drying.',
    topicId: 'Panen',
    topicEn: 'Harvest',
  },
  {
    id: 'photo_bawang_merah_2',
    type: 'photo',
    src: '/src/assets/journal/sukari_photo_06.jpg',
    dateId: '18 Des 2026',
    dateEn: 'Dec 18, 2026',
    titleId: 'Hasil Ikat Bawang Merah',
    titleEn: 'Shallot Harvest Bundles',
    captionId:
      'Detail umbi bawang merah segar berwarna cerah hasil budidaya petani lokal yang siap melalui proses sortasi.',
    captionEn:
      'Close-up of vibrant red shallot bulbs harvested by local farmers and ready for grading.',
    topicId: 'Panen',
    topicEn: 'Harvest',
  },
  {
    id: 'vid_inspeksi_lahan',
    type: 'video',
    src: '/src/assets/journal/sukari_video_02.mp4',
    posterUrl: '/src/assets/journal/sukari_video_02_poster.jpg',
    duration: '0:19',
    resolution: '1024×576',
    dateId: '18 Des 2026',
    dateEn: 'Dec 18, 2026',
    titleId: 'Kunjungan & Inspeksi Lahan',
    titleEn: 'Field Walk & Inspection',
    captionId:
      'Tinjauan singkat bersama tim di sela barisan kebun untuk memantau kesiapan tanaman dan kondisi lahan.',
    captionEn:
      'Brief walk-through along the vegetable beds with the team to inspect plant growth and field conditions.',
    topicId: 'Komunitas',
    topicEn: 'Community',
  },
  {
    id: 'photo_lanjaran_mentimun',
    type: 'photo',
    src: '/src/assets/journal/sukari_photo_07.jpg',
    dateId: '18 Des 2026',
    dateEn: 'Dec 18, 2026',
    titleId: 'Hamparan Lanjaran Mentimun',
    titleEn: 'Cucumber Trellis Rows',
    captionId:
      'Pemandangan luas barisan tanaman mentimun berbunga yang merambat rapi pada penyangga bambu di lahan mitra.',
    captionEn:
      'Wide view of flowering cucumber vines climbing neat bamboo trellises across the partner farm.',
    topicId: 'Budidaya',
    topicEn: 'Cultivation',
  },
  {
    id: 'photo_bibit_mentimun',
    type: 'photo',
    src: '/src/assets/journal/sukari_photo_08.jpg',
    dateId: '18 Des 2026',
    dateEn: 'Dec 18, 2026',
    titleId: 'Pertumbuhan Bibit Mentimun',
    titleEn: 'Young Cucumber Vines',
    captionId:
      'Tanaman mentimun muda tumbuh merata di atas bedengan mulsa dengan jarak tanam teratur untuk sirkulasi udara optimal.',
    captionEn:
      'Healthy young cucumber plants spaced evenly along mulched beds for strong airflow and growth.',
    topicId: 'Budidaya',
    topicEn: 'Cultivation',
  },
  {
    id: 'vid_persiapan_mulsa',
    type: 'video',
    src: '/src/assets/journal/sukari_video_04.mp4',
    posterUrl: '/src/assets/journal/sukari_video_04_poster.jpg',
    duration: '1:09',
    resolution: '848×478',
    dateId: '18 Des 2026',
    dateEn: 'Dec 18, 2026',
    titleId: 'Persiapan Bedengan & Mulsa',
    titleEn: 'Mulch Bed & Planting Prep',
    captionId:
      'Sorotan luas bedengan mulsa perak hitam yang tertata rapi untuk menjaga kelembapan tanah pada siklus tanam baru.',
    captionEn:
      'Wide sweep across neatly laid silver-black mulched beds prepared to retain soil moisture for the new planting cycle.',
    topicId: 'Irigasi',
    topicEn: 'Irrigation',
  },
  {
    id: 'photo_tandon_irigasi',
    type: 'photo',
    src: '/src/assets/journal/sukari_photo_02.jpg',
    dateId: '18 Des 2026',
    dateEn: 'Dec 18, 2026',
    titleId: 'Sistem Mulsa & Tandon Irigasi',
    titleEn: 'Mulched Beds & Irrigation Tank',
    captionId:
      'Tata letak lahan mulsa perak hitam yang terhubung langsung ke drum fertigasi biru di jalur tengah kebun.',
    captionEn:
      'Overview of the silver-black mulch field layout anchored by the central blue fertigation drum.',
    topicId: 'Irigasi',
    topicEn: 'Irrigation',
  },
  {
    id: 'photo_venturi',
    type: 'photo',
    src: '/src/assets/journal/sukari_photo_03.jpg',
    dateId: '18 Des 2026',
    dateEn: 'Dec 18, 2026',
    titleId: 'Tangki Fertigasi & Injektor Venturi',
    titleEn: 'Fertigation Tank & Venturi Valve',
    captionId:
      'Tampilan dekat tandon nutrisi biru dan injektor Venturi yang menyalurkan air serta nutrisi secara merata ke tanaman.',
    captionEn:
      'Close-up of the blue nutrient mixing drum connected to a Venturi injector for precise fertigation.',
    topicId: 'Irigasi',
    topicEn: 'Irrigation',
  },
  {
    id: 'photo_pipa_tetes',
    type: 'photo',
    src: '/src/assets/journal/sukari_photo_04.jpg',
    dateId: '18 Des 2026',
    dateEn: 'Dec 18, 2026',
    titleId: 'Jaringan Pipa Irigasi Tetes',
    titleEn: 'Drip Irrigation Manifold',
    captionId:
      'Katup distribusi pipa PVC yang mengatur aliran air terukur langsung ke setiap bedengan tanam.',
    captionEn:
      'PVC control valves directing measured water flow evenly into each mulched planting row.',
    topicId: 'Irigasi',
    topicEn: 'Irrigation',
  },
  {
    id: 'vid_kebun_jagung_laporan',
    type: 'video',
    src: '/src/assets/journal/sukari_video_06.mp4',
    posterUrl: '/src/assets/journal/sukari_video_06_poster.jpg',
    duration: '1:10',
    resolution: '640×352',
    dateId: '18 Des 2026',
    dateEn: 'Dec 18, 2026',
    titleId: 'Peninjauan Kebun Jagung',
    titleEn: 'Cornfield Field Report',
    captionId:
      'Laporan langsung dari tengah lahan jagung yang subur bersama pengelola kebun mengenai perkembangan tanaman.',
    captionEn:
      'On-site field update recorded directly inside the lush corn rows reviewing crop progress.',
    topicId: 'Budidaya',
    topicEn: 'Cultivation',
  },
  {
    id: 'vid_barisan_jagung',
    type: 'video',
    src: '/src/assets/journal/sukari_video_05.mp4',
    posterUrl: '/src/assets/journal/sukari_video_05_poster.jpg',
    duration: '0:36',
    resolution: '480×864',
    dateId: '18 Des 2026',
    dateEn: 'Dec 18, 2026',
    titleId: 'Barisan Tanaman Jagung Subur',
    titleEn: 'Healthy Cornfield Rows',
    captionId:
      'Rekaman jarak dekat tanaman jagung yang tumbuh tinggi dan hijau merata di sepanjang petak kebun mitra.',
    captionEn:
      'Close-up walkthrough of tall, healthy green corn stalks thriving across the partner farmland.',
    topicId: 'Budidaya',
    topicEn: 'Cultivation',
  },
  {
    id: 'vid_perawatan_jagung',
    type: 'video',
    src: '/src/assets/journal/sukari_video_07.mp4',
    posterUrl: '/src/assets/journal/sukari_video_07_poster.jpg',
    duration: '0:57',
    resolution: '478×850',
    dateId: '18 Des 2026',
    dateEn: 'Dec 18, 2026',
    titleId: 'Perawatan Tanaman di Lahan',
    titleEn: 'Daily Crop Care',
    captionId:
      'Aktivitas petani memeriksa batang jagung dan kelembapan tanah secara langsung di sekitar jalur pengairan.',
    captionEn:
      'Partner farmer checking corn stalks and soil moisture directly along the irrigation channels.',
    topicId: 'Budidaya',
    topicEn: 'Cultivation',
  },
];
