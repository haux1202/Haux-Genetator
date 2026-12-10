import type {
  OutfitStyle,
  TownAgeGroup,
  TownBuildingSpec,
  TownInteractiveNote,
  TownResidentSpec,
  VoiceActorName,
} from '../types';

// 15 Enterable, Furnished Buildings organized in a cozy walkable town (north & south avenues + central plaza)
export const TOWN_BUILDINGS: TownBuildingSpec[] = [
  {
    id: 'house-bima',
    category: 'residence',
    nameId: 'Rumah Bima & Keluarga',
    nameEn: "Bima's Family Home",
    districtId: 'Permukiman Barat',
    districtEn: 'West Neighborhood',
    wallColor: '#F5EDE0',
    roofColor: '#B45309',
    trimColor: '#78350F',
    accentColor: '#0EA5E9',
    floorColor: '#A1623B',
    worldX: -32,
    worldZ: -11.5,
    facingYaw: 0,
    width: 6.2,
    depth: 5.2,
    height: 3.8,
    mapX: 12,
    mapY: 28,
    ownerName: 'Bima',
    noteIds: ['note-bima-diary'],
  },
  {
    id: 'house-nenek',
    category: 'residence',
    nameId: 'Rumah Nenek Sari',
    nameEn: "Grandma Sari's Cottage",
    districtId: 'Permukiman Barat',
    districtEn: 'West Neighborhood',
    wallColor: '#FBF3E4',
    roofColor: '#9A3412',
    trimColor: '#713F12',
    accentColor: '#F59E0B',
    floorColor: '#8B5A3C',
    worldX: -22.5,
    worldZ: -11.5,
    facingYaw: 0,
    width: 6.0,
    depth: 5.2,
    height: 3.7,
    mapX: 22,
    mapY: 28,
    ownerName: 'Nenek Sari',
    noteIds: ['note-nenek-recipe'],
  },
  {
    id: 'house-kakek',
    category: 'residence',
    nameId: 'Rumah Kakek Darma',
    nameEn: "Grandpa Darma's House",
    districtId: 'Permukiman Barat',
    districtEn: 'West Neighborhood',
    wallColor: '#E8ECEF',
    roofColor: '#334155',
    trimColor: '#5C4033',
    accentColor: '#10B981',
    floorColor: '#9A6B4A',
    worldX: -13,
    worldZ: -11.5,
    facingYaw: 0,
    width: 6.0,
    depth: 5.0,
    height: 3.7,
    mapX: 33,
    mapY: 28,
    ownerName: 'Kakek Darma',
    noteIds: ['note-kakek-letter'],
  },
  {
    id: 'house-sari',
    category: 'residence',
    nameId: 'Studio Rumah Sari',
    nameEn: "Sari's Painter Home",
    districtId: 'Permukiman Barat',
    districtEn: 'West Neighborhood',
    wallColor: '#FEF3C7',
    roofColor: '#BE123C',
    trimColor: '#881337',
    accentColor: '#FB7185',
    floorColor: '#B47B56',
    worldX: -32,
    worldZ: 11.5,
    facingYaw: Math.PI,
    width: 6.0,
    depth: 5.0,
    height: 3.7,
    mapX: 12,
    mapY: 74,
    ownerName: 'Sari',
    noteIds: ['note-sari-sketch'],
  },
  {
    id: 'house-andi',
    category: 'residence',
    nameId: 'Rumah Keluarga Andi',
    nameEn: "Andi's Residence",
    districtId: 'Permukiman Selatan',
    districtEn: 'South Homes',
    wallColor: '#E0F2FE',
    roofColor: '#1D4ED8',
    trimColor: '#1E3A8A',
    accentColor: '#38BDF8',
    floorColor: '#9D6B4B',
    worldX: -22.5,
    worldZ: 11.5,
    facingYaw: Math.PI,
    width: 6.2,
    depth: 5.2,
    height: 3.8,
    mapX: 23,
    mapY: 74,
    ownerName: 'Pak Andi & Keluarga',
    noteIds: ['note-andi-chat'],
  },
  {
    id: 'house-pak-rt',
    category: 'residence',
    nameId: 'Rumah Pak RT Wibowo',
    nameEn: "Elder Wibowo's House",
    districtId: 'Alun-Alun Tengah',
    districtEn: 'Town Square',
    wallColor: '#F3E8D2',
    roofColor: '#0F766E',
    trimColor: '#451A03',
    accentColor: '#14B8A6',
    floorColor: '#8C583A',
    worldX: -13,
    worldZ: 11.5,
    facingYaw: Math.PI,
    width: 6.2,
    depth: 5.2,
    height: 3.8,
    mapX: 34,
    mapY: 74,
    ownerName: 'Pak RT Wibowo',
    noteIds: ['note-rt-notice'],
  },
  {
    id: 'school',
    category: 'school',
    nameId: 'Sekolah Dasar Harapan',
    nameEn: 'Harapan Elementary School',
    districtId: 'Distrik Pendidikan',
    districtEn: 'Civic District',
    wallColor: '#FEF9C3',
    roofColor: '#DC2626',
    trimColor: '#7C2D12',
    accentColor: '#2563EB',
    floorColor: '#D6B88D',
    worldX: -2.5,
    worldZ: -12.5,
    facingYaw: 0,
    width: 8.6,
    depth: 6.0,
    height: 4.4,
    mapX: 48,
    mapY: 24,
    ownerName: 'Ibu Guru Ratna',
    noteIds: ['note-school-board'],
  },
  {
    id: 'library-hall',
    category: 'library',
    nameId: 'Perpustakaan & Balai Kota',
    nameEn: 'Town Library & Hall',
    districtId: 'Alun-Alun Tengah',
    districtEn: 'Civic District',
    wallColor: '#F1E8D9',
    roofColor: '#475569',
    trimColor: '#334155',
    accentColor: '#F59E0B',
    floorColor: '#8B5E3C',
    worldX: 8.5,
    worldZ: -12.5,
    facingYaw: 0,
    width: 8.2,
    depth: 5.8,
    height: 4.6,
    mapX: 62,
    mapY: 24,
    ownerName: 'Pustakawan Maya',
    noteIds: ['note-library-chronicle'],
  },
  {
    id: 'hospital',
    category: 'hospital',
    nameId: 'Rumah Sakit Klinik Sehat',
    nameEn: 'Sehat Town Hospital',
    districtId: 'Distrik Layanan',
    districtEn: 'Medical & Services',
    wallColor: '#F8FAFC',
    roofColor: '#E11D48',
    trimColor: '#0F172A',
    accentColor: '#EF4444',
    floorColor: '#CBD5E1',
    worldX: 20,
    worldZ: -12.5,
    facingYaw: 0,
    width: 8.8,
    depth: 6.0,
    height: 4.5,
    mapX: 77,
    mapY: 24,
    ownerName: 'dr. Hendra & Suster Nia',
    noteIds: ['note-hospital-chart'],
  },
  {
    id: 'cafe-kedai',
    category: 'cafe',
    nameId: 'Kafe Kopi Hangat',
    nameEn: 'Warm Brew Cafe',
    districtId: 'Alun-Alun Tengah',
    districtEn: 'Town Square',
    wallColor: '#FCE7C8',
    roofColor: '#92400E',
    trimColor: '#451A03',
    accentColor: '#D97706',
    floorColor: '#7C4D30',
    worldX: -2.5,
    worldZ: 11.5,
    facingYaw: Math.PI,
    width: 6.8,
    depth: 5.2,
    height: 3.8,
    mapX: 48,
    mapY: 74,
    ownerName: 'Barista Raka',
    noteIds: ['note-cafe-menu'],
  },
  {
    id: 'bakery',
    category: 'bakery',
    nameId: 'Toko Roti Harum',
    nameEn: 'Golden Hearth Bakery',
    districtId: 'Pusat Kuliner',
    districtEn: 'Market Row',
    wallColor: '#FFEDD5',
    roofColor: '#EA580C',
    trimColor: '#7C2D12',
    accentColor: '#FBBF24',
    floorColor: '#A66F47',
    worldX: 7.5,
    worldZ: 11.5,
    facingYaw: Math.PI,
    width: 6.4,
    depth: 5.2,
    height: 3.8,
    mapX: 60,
    mapY: 74,
    ownerName: 'Ibu Roti Laras',
    noteIds: ['note-bakery-order'],
  },
  {
    id: 'market-shop',
    category: 'market',
    nameId: 'Pasar & Toko Segar',
    nameEn: 'Fresh Town Market',
    districtId: 'Pusat Kuliner',
    districtEn: 'Market Row',
    wallColor: '#ECFDF5',
    roofColor: '#059669',
    trimColor: '#064E3B',
    accentColor: '#10B981',
    floorColor: '#94A3B8',
    worldX: 17.5,
    worldZ: 11.5,
    facingYaw: Math.PI,
    width: 7.4,
    depth: 5.4,
    height: 3.9,
    mapX: 72,
    mapY: 74,
    ownerName: 'Pedagang Yanto',
    noteIds: ['note-market-ledger'],
  },
  {
    id: 'moto-workshop',
    category: 'moto_workshop',
    nameId: 'Bengkel Motor Jaya',
    nameEn: 'Jaya Motorcycle Workshop',
    districtId: 'Kawasan Otomotif',
    districtEn: 'East Garage Row',
    wallColor: '#E2E8F0',
    roofColor: '#1E293B',
    trimColor: '#F59E0B',
    accentColor: '#F97316',
    floorColor: '#475569',
    worldX: 30.5,
    worldZ: -12.0,
    facingYaw: 0,
    width: 7.4,
    depth: 5.6,
    height: 4.1,
    mapX: 89,
    mapY: 28,
    ownerName: 'Bang Tono Mekanik',
    noteIds: ['note-moto-ticket'],
  },
  {
    id: 'car-garage',
    category: 'car_garage',
    nameId: 'Bengkel Mobil Maju',
    nameEn: 'Maju Auto Car Garage',
    districtId: 'Kawasan Otomotif',
    districtEn: 'East Garage Row',
    wallColor: '#CBD5E1',
    roofColor: '#0F172A',
    trimColor: '#DC2626',
    accentColor: '#38BDF8',
    floorColor: '#334155',
    worldX: 29.5,
    worldZ: 12.0,
    facingYaw: Math.PI,
    width: 8.6,
    depth: 6.0,
    height: 4.4,
    mapX: 87,
    mapY: 74,
    ownerName: 'Mas Budi Montir',
    noteIds: ['note-car-ticket'],
  },
  {
    id: 'tech-lab',
    category: 'lab',
    nameId: 'Rumah Lab & Inovasi Koko',
    nameEn: "Koko's Tech Workshop",
    districtId: 'Bukit Timur',
    districtEn: 'East Hill',
    wallColor: '#DCE6F2',
    roofColor: '#1D4ED8',
    trimColor: '#0F172A',
    accentColor: '#06B6D4',
    floorColor: '#64748B',
    worldX: 39.5,
    worldZ: 0,
    facingYaw: -Math.PI / 2,
    width: 6.4,
    depth: 5.6,
    height: 4.2,
    mapX: 95,
    mapY: 50,
    ownerName: 'Koko-Bot & Prof. Adi',
    noteIds: ['note-lab-blueprint'],
  },
];

// Game-style Interactive Notes scattered across homes, school, clinic, garages, and plaza
export const TOWN_INTERACTIVE_NOTES: TownInteractiveNote[] = [
  {
    id: 'note-bima-diary',
    buildingId: 'house-bima',
    kind: 'diary',
    titleId: 'Buku Catatan Penemuan Bima',
    titleEn: "Bima's Invention Notebook",
    author: 'Bima',
    dateStamp: 'Hari Ini · 07:15',
    linesId: [
      'Catatan #14: Kincir air bambu sudah mulai berputar stabil di sungai utara.',
      'Jangan lupa ambil baut cadangan di Bengkel Motor Jaya dan cek Nenek Sari sebelum siang!',
    ],
    linesEn: [
      'Log #14: The bamboo waterwheel spins steadily along the north stream.',
      'Remember to grab spare bolts at Jaya Motorcycle Workshop and visit Grandma Sari before noon!',
    ],
    clueId: 'Target Berikutnya: Bengkel Motor Jaya & Rumah Nenek Sari',
    clueEn: 'Next Stop: Jaya Motorcycle Workshop & Grandma Sari',
    localOffset: [1.4, 0, -0.9],
  },
  {
    id: 'note-nenek-recipe',
    buildingId: 'house-nenek',
    kind: 'recipe',
    titleId: 'Resep Rahasia Sup Rempah Nenek',
    titleEn: "Grandma Sari's Secret Spice Broth",
    author: 'Nenek Sari',
    dateStamp: 'Resep Keluarga',
    linesId: [
      '1. Rebus jahe bakar, serai, dan daun pandan sampai aroma wanginya memenuhi dapur.',
      '2. Aduk perlahan sambil menunggu cucu dan tetangga datang mencicipi sup hangat!',
    ],
    linesEn: [
      '1. Simmer roasted ginger, lemongrass, and pandan until warm fragrance fills the kitchen.',
      '2. Stir gently before neighbors and grandkids arrive for lunch!',
    ],
    clueId: 'Aroma rempah tercium sampai ke teras depan',
    clueEn: 'Warm broth aroma drifts toward the front porch',
    localOffset: [-1.3, 0, -0.7],
  },
  {
    id: 'note-kakek-letter',
    buildingId: 'house-kakek',
    kind: 'note',
    titleId: 'Surat Lama di Meja Kakek',
    titleEn: "Old Letter on Grandpa's Desk",
    author: 'Kakek Darma',
    dateStamp: 'Arsip Lama',
    linesId: [
      'Sahabatku, menara jam di Perpustakaan Kota menyimpan kunci ruang sejarah desa.',
      'Jika ada masalah listrik atau mesin tua, tanya mekanik di Bengkel Mobil Maju.',
    ],
    linesEn: [
      'Dear friend, the Town Library clocktower holds the key to our village archives.',
      'For vintage engine trouble, ask the mechanics at Maju Auto Car Garage.',
    ],
    clueId: 'Petunjuk: Periksa arsip di Perpustakaan Kota',
    clueEn: 'Clue: Check the Town Library archives',
    localOffset: [1.2, 0, -1.0],
  },
  {
    id: 'note-sari-sketch',
    buildingId: 'house-sari',
    kind: 'note',
    titleId: 'Sketsa Lukisan Kota',
    titleEn: 'Town Panorama Sketch',
    author: 'Sari',
    dateStamp: 'Studio Seni',
    linesId: [
      'Warna langit sore paling indah terlihat dari Taman Alun-Alun dekat Kafe Kopi Hangat.',
      'Besok anak-anak sekolah mau melukis bersama di halaman depan!',
    ],
    linesEn: [
      'Sunset paints the sky brightest from Town Square right across from Warm Brew Cafe.',
      'Tomorrow the school kids are joining an outdoor sketching club!',
    ],
    localOffset: [-1.1, 0, -0.8],
  },
  {
    id: 'note-andi-chat',
    buildingId: 'house-andi',
    kind: 'phone_chat',
    titleId: 'Pesan Ponsel Keluarga Andi',
    titleEn: "Andi's Family Chat",
    author: 'Pak Andi',
    dateStamp: '08:05',
    linesId: [
      'Ibu Andi: "Mas, motor sudah dibawa ke Bengkel Motor Jaya belum? Rantai bunyi terus!"',
      'Pak Andi: "Sudah diantar ke Bang Tono barusan, nanti sore langsung diambil."',
    ],
    linesEn: [
      'Mrs. Andi: "Did you drop the motorbike at Jaya Workshop yet? The chain was rattling!"',
      'Andi: "Just left it with Tono—ready to pick up this afternoon."',
    ],
    localOffset: [1.1, 0, -0.8],
  },
  {
    id: 'note-rt-notice',
    buildingId: 'house-pak-rt',
    kind: 'note',
    titleId: 'Agenda Kerja Bakti Warga',
    titleEn: 'Neighborhood Bulletin',
    author: 'Pak RT Wibowo',
    dateStamp: 'Pengumuman Resmi',
    linesId: [
      'Seluruh 50 warga kota diundang merapikan taman alun-alun hari Minggu pukul 07:00.',
      'Klinik Sehat & Toko Roti Harum menyediakan sarapan hangat gratis!',
    ],
    linesEn: [
      'All 50 residents are invited to Town Square clean-up this Sunday at 07:00 AM.',
      'Sehat Clinic & Golden Hearth Bakery will bring warm breakfast!',
    ],
    localOffset: [-1.0, 0, -0.9],
  },
  {
    id: 'note-school-board',
    buildingId: 'school',
    kind: 'school_board',
    titleId: 'Papan Jadwal Pelajaran SD Harapan',
    titleEn: 'Harapan School Lesson Board',
    author: 'Ibu Guru Ratna',
    dateStamp: 'Kelas Pagi',
    linesId: [
      '08:00 Sains Alam — Mengamati daur ulang & energi air bersama murid kelas 5.',
      '10:30 Kunjungan Lapangan — Menuju Balai Perpustakaan dan Lab Inovasi!',
    ],
    linesEn: [
      '08:00 Science Class — Clean water power & recycling experiment.',
      '10:30 Field Walk — Visiting the Town Library & Innovation Lab!',
    ],
    clueId: 'Tugas Siswa: Tulis 1 ide ramah lingkungan di buku',
    clueEn: 'Homework: Sketch one eco-friendly invention',
    localOffset: [0, 0, -1.5],
  },
  {
    id: 'note-library-chronicle',
    buildingId: 'library-hall',
    kind: 'diary',
    titleId: 'Babad Sejarah Kota Nusantara',
    titleEn: 'Chronicle of Nusantara Town',
    author: 'Pustakawan Maya',
    dateStamp: 'Rak Utama #01',
    linesId: [
      'Kota ini berdiri di atas mata air jernih dan dikelilingi 15 bangunan layanan serta rumah warga.',
      'Setiap warga—dari anak sekolah hingga mekanik dan dokter—saling membantu tiap hari.',
    ],
    linesEn: [
      'Built beside a clear mountain spring, this town unites 15 homes and civic workshops.',
      'From students to mechanics and doctors, every citizen keeps the town thriving.',
    ],
    localOffset: [1.5, 0, -1.1],
  },
  {
    id: 'note-hospital-chart',
    buildingId: 'hospital',
    kind: 'medical_chart',
    titleId: 'Papan Rekam Medis Klinik Sehat',
    titleEn: 'Clinic Daily Wellness Chart',
    author: 'dr. Hendra',
    dateStamp: 'Shift Pagi',
    linesId: [
      'Pasien Bangsal 1: Kakek Darma (Cek tekanan darah rutin — Kondisi Sehat & Bugar!).',
      'Stok vitamin anak & kotak P3K sekolah sudah dikirim oleh Suster Nia.',
    ],
    linesEn: [
      'Ward 1: Grandpa Darma (Routine blood pressure check — Fit & Healthy!).',
      'School first-aid kits and vitamins restocked by Nurse Nia.',
    ],
    clueId: 'Tips Dokter: Minum air hangat & istirahat cukup!',
    clueEn: 'Doctor Tip: Stay hydrated and rest well!',
    localOffset: [-1.4, 0, -1.1],
  },
  {
    id: 'note-cafe-menu',
    buildingId: 'cafe-kedai',
    kind: 'recipe',
    titleId: 'Papan Menu Kafe Kopi Hangat',
    titleEn: 'Warm Brew Chalkboard Menu',
    author: 'Barista Raka',
    dateStamp: 'Spesial Hari Ini',
    linesId: [
      '• Kopi Susu Gula Aren Hangat · Teh Melati Madu · Cokelat Panas Anak.',
      'Catatan Barista: Jangan lupa antar 2 gelas kopi ke Bengkel Mobil di seberang!',
    ],
    linesEn: [
      '• Palm Sugar Latte · Honey Jasmine Tea · Kids Hot Cocoa.',
      'Barista Note: Deliver two hot coffees across the road to the Car Garage!',
    ],
    localOffset: [1.1, 0, -0.8],
  },
  {
    id: 'note-bakery-order',
    buildingId: 'bakery',
    kind: 'recipe',
    titleId: 'Catatan Pesanan Roti Pagi',
    titleEn: 'Morning Bakery Oven Log',
    author: 'Ibu Laras',
    dateStamp: '06:30',
    linesId: [
      'Roti Cokelat (20 potong) -> Untuk anak-anak SD Harapan.',
      'Roti Gandum Hangat (10 potong) -> Pesanan dokter & perawat Klinik Sehat.',
    ],
    linesEn: [
      'Chocolate Buns (20 pcs) -> Reserved for Harapan School.',
      'Whole Wheat Loaves (10 pcs) -> Clinic staff morning order.',
    ],
    localOffset: [-1.0, 0, -0.8],
  },
  {
    id: 'note-market-ledger',
    buildingId: 'market-shop',
    kind: 'note',
    titleId: 'Daftar Harga Bahan Segar',
    titleEn: 'Fresh Market Price Board',
    author: 'Pedagang Yanto',
    dateStamp: 'Pagi Ini',
    linesId: [
      'Sayur Organik Segar, Buah Jeruk Manis, Rempah Dapur Nenek, dan Beras Wangi.',
      'Diskon khusus 20% bagi warga yang membawa tas belanja kain sendiri!',
    ],
    linesEn: [
      'Fresh Greens, Sweet Oranges, Kitchen Spices, and Fragrant Rice.',
      '20% discount for shoppers bringing reusable cloth bags!',
    ],
    localOffset: [1.2, 0, -0.9],
  },
  {
    id: 'note-moto-ticket',
    buildingId: 'moto-workshop',
    kind: 'work_order',
    titleId: 'Surat Perintah Servis Motor #088',
    titleEn: 'Moto Repair Ticket #088',
    author: 'Bang Tono Mekanik',
    dateStamp: 'Bengkel Motor Jaya',
    linesId: [
      'Unit: Motor Klasik Merah Pak Andi — Keluhan: Rantai kendor & ganti oli mesin.',
      'Status: Rantai sudah disetel presisi, kampas rem dicek aman!',
    ],
    linesEn: [
      'Unit: Red Street Moto — Service: Chain tension & fresh engine oil.',
      'Status: Chain calibrated, brake pads inspected and ready!',
    ],
    clueId: 'Peralatan lengkap tersedia di rak kunci pas',
    clueEn: 'Wrench set ready on the tool wall',
    localOffset: [-1.4, 0, -1.0],
  },
  {
    id: 'note-car-ticket',
    buildingId: 'car-garage',
    kind: 'work_order',
    titleId: 'Lembar Inspeksi Mobil #104',
    titleEn: 'Auto Garage Bay Ticket #104',
    author: 'Mas Budi Montir',
    dateStamp: 'Bengkel Mobil Maju',
    linesId: [
      'Unit: Sedan Biru Metalik — Pekerjaan: Balancing roda depan, cek aki, dan tune-up mesin.',
      'Catatan Montir: Tekanan ban 32 PSI terisi penuh, siap jalan jarak jauh!',
    ],
    linesEn: [
      'Unit: Metallic Blue Sedan — Work: Wheel balance, battery test & tune-up.',
      'Mechanic Log: Tire pressure 32 PSI balanced, road-test ready!',
    ],
    localOffset: [1.6, 0, -1.0],
  },
  {
    id: 'note-lab-blueprint',
    buildingId: 'tech-lab',
    kind: 'work_order',
    titleId: 'Cetak Biru Robot & Energi Bersih',
    titleEn: 'Clean Grid Blueprint',
    author: 'Prof. Adi & Koko-Bot',
    dateStamp: 'Proyek Kota',
    linesId: [
      'Panel surya di atap Sekolah, Klinik, dan kedua Bengkel kini terhubung ke baterai pusat.',
      'Efisiensi listrik kota mencapai 98% sepanjang hari!',
    ],
    linesEn: [
      'Solar arrays on the School, Hospital, and both Workshops now link to the clean microgrid.',
      'Town energy efficiency at 98%!',
    ],
    localOffset: [-1.2, 0, -0.8],
  },
  {
    id: 'note-plaza-board',
    buildingId: 'outdoor',
    kind: 'note',
    titleId: 'Papan Informasi Alun-Alun Kota',
    titleEn: 'Town Square Noticeboard',
    author: 'Balai Kota',
    dateStamp: 'Info Kota',
    linesId: [
      'Selamat datang di Kota Harapan! Di kota ini tinggal 50 warga dengan 15 bangunan yang bisa kamu masuki.',
      'Gunakan Peta Kota (Stardew Map) untuk melompat cepat ke Sekolah, Rumah Sakit, Bengkel Motor, Bengkel Mobil, atau rumah warga!',
    ],
    linesEn: [
      'Welcome to Harapan Town! Home to 50 citizens and 15 fully furnished buildings you can enter.',
      'Open the Town Map anytime to jump to the School, Hospital, Moto Shop, Car Garage, or any neighbor house!',
    ],
    localOffset: [0, 0, 0],
  },
];

// Deterministic generator producing 50 rich, distinct Town Residents (Children, Teens, Adults, Elders)
const FIRST_NAMES_M = [
  'Adi', 'Budi', 'Cakra', 'Dani', 'Eko', 'Fajar', 'Gilang', 'Hendra', 'Ilham', 'Joko',
  'Kurnia', 'Lukman', 'Maman', 'Naufal', 'Oki', 'Putra', 'Raka', 'Satria', 'Tono', 'Umar',
  'Vino', 'Wahyu', 'Yanto', 'Zaki', 'Darma',
];
const FIRST_NAMES_F = [
  'Ayu', 'Bella', 'Citra', 'Dewi', 'Elsa', 'Fitri', 'Gita', 'Hana', 'Intan', 'Jihan',
  'Kartika', 'Laras', 'Maya', 'Nadia', 'Olivia', 'Putri', 'Rani', 'Ratna', 'Sari', 'Tari',
  'Umi', 'Vira', 'Wulan', 'Yuni', 'Zahra',
];

const SKIN_TONES = ['#F2C9A8', '#E5B28A', '#DCA37B', '#CE926A', '#BA7B54', '#F5D2B8'];
const HAIR_DARK = ['#1E1B18', '#29221E', '#3B2820', '#18181B', '#4A2E20'];
const HAIR_ELDER = ['#E2E8F0', '#CBD5E1', '#D1D5DB', '#94A3B8'];
const SHIRT_COLORS = [
  '#0EA5E9', '#F59E0B', '#10B981', '#EF4444', '#8B5CF6',
  '#EC4899', '#14B8A6', '#F97316', '#3B82F6', '#84CC16',
];
const SECONDARY_COLORS = ['#1E293B', '#334155', '#78350F', '#0F766E', '#312E81', '#475569'];

interface CitizenTemplate {
  name: string;
  ageGroup: TownAgeGroup;
  roleId: string;
  roleEn: string;
  homeBuildingId: string;
  workBuildingId: string;
  outfit: OutfitStyle;
  voiceActor: VoiceActorName;
  wanderCenter: [number, number];
  greetingId: string;
  greetingEn: string;
}

const KEY_CITIZENS: CitizenTemplate[] = [
  { name: 'Nenek Sari', ageGroup: 'elder_woman', roleId: 'Nenek Pembuat Jamu & Sup', roleEn: 'Village Grandma', homeBuildingId: 'house-nenek', workBuildingId: 'house-nenek', outfit: 'traditional_batik', voiceActor: 'Kore', wanderCenter: [-22.5, -6.8], greetingId: 'Halo cucuku! Mampir ke rumah nenek ya, sup hangat baru matang!', greetingEn: 'Hello dear! Stop by Grandma’s cottage for warm broth!' },
  { name: 'Kakek Darma', ageGroup: 'elder_man', roleId: 'Kakek Penjaga Sejarah', roleEn: 'Town Elder', homeBuildingId: 'house-kakek', workBuildingId: 'library-hall', outfit: 'traditional_batik', voiceActor: 'Charon', wanderCenter: [-13, -6.5], greetingId: 'Selamat pagi anak muda! Kota kita makin ramai hari ini.', greetingEn: 'Good morning young friend! The town is lively today.' },
  { name: 'Ibu Guru Ratna', ageGroup: 'adult', roleId: 'Guru SD Harapan', roleEn: 'School Teacher', homeBuildingId: 'house-pak-rt', workBuildingId: 'school', outfit: 'school_uniform', voiceActor: 'Kore', wanderCenter: [-2.5, -7.2], greetingId: 'Jangan lupa masuk ke ruang kelas SD Harapan, papan tulis sudah siap!', greetingEn: 'Step inside Harapan School anytime—the lesson board is ready!' },
  { name: 'dr. Hendra', ageGroup: 'adult', roleId: 'Dokter Kepala Klinik', roleEn: 'Head Doctor', homeBuildingId: 'house-andi', workBuildingId: 'hospital', outfit: 'doctor_coat', voiceActor: 'Charon', wanderCenter: [20, -7.2], greetingId: 'Selalu jaga kesehatan ya! Klinik Sehat buka melayani warga 24 jam.', greetingEn: 'Stay healthy! Sehat Hospital is always open for citizens.' },
  { name: 'Suster Nia', ageGroup: 'adult', roleId: 'Perawat Klinik Sehat', roleEn: 'Clinic Nurse', homeBuildingId: 'house-sari', workBuildingId: 'hospital', outfit: 'doctor_coat', voiceActor: 'Kore', wanderCenter: [18.5, -5.0], greetingId: 'Pagi! Saya baru saja mengantar vitamin anak ke sekolah.', greetingEn: 'Morning! Just delivered fresh vitamins to the school.' },
  { name: 'Bang Tono', ageGroup: 'adult', roleId: 'Kepala Mekanik Motor', roleEn: 'Motorcycle Mechanic', homeBuildingId: 'house-andi', workBuildingId: 'moto-workshop', outfit: 'mechanic_overall', voiceActor: 'Fenrir', wanderCenter: [30.5, -6.8], greetingId: 'Motor brebet atau rem kurang pakem? Bawa masuk ke Bengkel Motor Jaya!', greetingEn: 'Engine sputtering? Bring your bike into Jaya Moto Workshop!' },
  { name: 'Mas Budi', ageGroup: 'adult', roleId: 'Montir Bengkel Mobil', roleEn: 'Car Mechanic', homeBuildingId: 'house-bima', workBuildingId: 'car-garage', outfit: 'mechanic_overall', voiceActor: 'Fenrir', wanderCenter: [29.5, 6.8], greetingId: 'Di Bengkel Mobil Maju kami cek mesin, ban, sampai kelistrikan mobil!', greetingEn: 'At Maju Car Garage we tune engines, tires, and full chassis!' },
  { name: 'Barista Raka', ageGroup: 'adult', roleId: 'Barista Kafe Kopi', roleEn: 'Cafe Barista', homeBuildingId: 'house-sari', workBuildingId: 'cafe-kedai', outfit: 'apron_cafe', voiceActor: 'Puck', wanderCenter: [-2.5, 6.5], greetingId: 'Aroma kopi aren hangatnya tercium kan? Ayo duduk santai di kafe!', greetingEn: 'Smell that fresh espresso? Grab a cozy seat in the cafe!' },
  { name: 'Ibu Laras', ageGroup: 'adult', roleId: 'Pembuat Roti', roleEn: 'Master Baker', homeBuildingId: 'house-nenek', workBuildingId: 'bakery', outfit: 'apron_cafe', voiceActor: 'Kore', wanderCenter: [7.5, 6.5], greetingId: 'Roti gandum dan croissant baru keluar dari oven batu!', greetingEn: 'Warm loaves just came right out of the brick oven!' },
  { name: 'Pedagang Yanto', ageGroup: 'adult', roleId: 'Pedagang Pasar Segar', roleEn: 'Market Grocer', homeBuildingId: 'house-kakek', workBuildingId: 'market-shop', outfit: 'apron_cafe', voiceActor: 'Fenrir', wanderCenter: [17.5, 6.5], greetingId: 'Sayur dan buah segar baru datang dari kebun desa sebelah!', greetingEn: 'Crisp produce and fruit fresh from the valley farms!' },
  { name: 'Pustakawan Maya', ageGroup: 'adult', roleId: 'Kepala Perpustakaan', roleEn: 'Town Librarian', homeBuildingId: 'house-pak-rt', workBuildingId: 'library-hall', outfit: 'jacket_denim', voiceActor: 'Kore', wanderCenter: [8.5, -7.2], greetingId: 'Rak sejarah kota di perpustakaan punya banyak catatan menarik.', greetingEn: 'Our library shelves hold fascinating town chronicles.' },
  { name: 'Pak RT Wibowo', ageGroup: 'elder_man', roleId: 'Ketua Warga Kota', roleEn: 'Town Mayor / Elder', homeBuildingId: 'house-pak-rt', workBuildingId: 'library-hall', outfit: 'traditional_batik', voiceActor: 'Charon', wanderCenter: [-10, 5.5], greetingId: 'Semua 15 bangunan di kota terbuka buat kamu kunjungi kapan saja!', greetingEn: 'All 15 buildings in town are open for you to step inside anytime!' },
  { name: 'Prof. Adi', ageGroup: 'elder_man', roleId: 'Ilmuwan Lab Inovasi', roleEn: 'Tech Lab Director', homeBuildingId: 'house-kakek', workBuildingId: 'tech-lab', outfit: 'doctor_coat', voiceActor: 'Charon', wanderCenter: [34.5, 0], greetingId: 'Energi bersih kota berjalan lancar berkat bantuan Koko-Bot dan Bima!', greetingEn: 'Our clean grid runs smoothly thanks to Koko-Bot and Bima!' },
  { name: 'Nenek Murni', ageGroup: 'elder_woman', roleId: 'Nenek Penjual Bunga', roleEn: 'Flower Grandma', homeBuildingId: 'house-nenek', workBuildingId: 'market-shop', outfit: 'traditional_batik', voiceActor: 'Kore', wanderCenter: [-16, 0.8], greetingId: 'Bunga melati dan mawar pagi ini harum sekali di alun-alun!', greetingEn: 'Jasmine and roses smell lovely in the square this morning!' },
  { name: 'Kakek Slamet', ageGroup: 'elder_man', roleId: 'Kakek Tukang Kayu', roleEn: 'Master Carpenter', homeBuildingId: 'house-kakek', workBuildingId: 'moto-workshop', outfit: 'casual_knit', voiceActor: 'Charon', wanderCenter: [-6, -2.5], greetingId: 'Meja dan kursi sekolah itu aku sendiri yang memahatnya dulu!', greetingEn: 'I hand-carved those elementary school desks years ago!' },
];

export const TOWN_RESIDENTS: TownResidentSpec[] = Array.from({ length: 50 }, (_, idx) => {
  const bldgList = TOWN_BUILDINGS;
  const preset = KEY_CITIZENS[idx];

  if (preset) {
    const isElder = preset.ageGroup === 'elder_man' || preset.ageGroup === 'elder_woman';
    return {
      id: `res-${idx + 1}`,
      name: preset.name,
      ageGroup: preset.ageGroup,
      roleId: preset.roleId,
      roleEn: preset.roleEn,
      homeBuildingId: preset.homeBuildingId,
      workBuildingId: preset.workBuildingId,
      outfit: preset.outfit,
      skinColor: SKIN_TONES[idx % SKIN_TONES.length],
      hairColor: isElder ? HAIR_ELDER[idx % HAIR_ELDER.length] : HAIR_DARK[idx % HAIR_DARK.length],
      primaryColor: SHIRT_COLORS[idx % SHIRT_COLORS.length],
      secondaryColor: SECONDARY_COLORS[idx % SECONDARY_COLORS.length],
      accentColor: '#F59E0B',
      accessory:
        preset.ageGroup === 'elder_woman' || preset.ageGroup === 'elder_man' || preset.roleId.includes('Guru')
          ? 'glasses'
          : preset.outfit === 'mechanic_overall'
            ? 'hat'
            : 'none',
      voiceActor: preset.voiceActor,
      wanderCenter: preset.wanderCenter,
      wanderRadius: 3.2,
      greetingId: preset.greetingId,
      greetingEn: preset.greetingEn,
    };
  }

  // Remaining 35 diverse townsfolk: children (students), teens, adults, mechanics, nurses, elders
  const ageCycle: TownAgeGroup[] = ['child', 'adult', 'child', 'teen', 'adult', 'elder_woman', 'elder_man'];
  const ageGroup = ageCycle[idx % ageCycle.length];
  const isFemale = idx % 2 === 1;
  const namePool = isFemale ? FIRST_NAMES_F : FIRST_NAMES_M;
  const rawName = namePool[(idx * 3) % namePool.length];
  const displayName =
    ageGroup === 'elder_woman'
      ? `Nenek ${rawName}`
      : ageGroup === 'elder_man'
        ? `Kakek ${rawName}`
        : ageGroup === 'child'
          ? `Adik ${rawName}`
          : rawName;

  const homeBldg = bldgList[idx % 6];
  const workBldg =
    ageGroup === 'child'
      ? bldgList.find((b) => b.id === 'school')!
      : ageGroup === 'teen'
        ? bldgList[6 + (idx % 4)]
        : bldgList[6 + (idx % 9)];

  const outfitByRole: OutfitStyle =
    ageGroup === 'child'
      ? 'school_uniform'
      : workBldg.category === 'hospital'
        ? 'doctor_coat'
        : workBldg.category === 'moto_workshop' || workBldg.category === 'car_garage'
          ? 'mechanic_overall'
          : workBldg.category === 'cafe' || workBldg.category === 'bakery'
            ? 'apron_cafe'
            : ageGroup === 'elder_woman' || ageGroup === 'elder_man'
              ? 'traditional_batik'
              : idx % 3 === 0
                ? 'sport_tracksuit'
                : idx % 2 === 0
                  ? 'jacket_denim'
                  : 'casual_knit';

  const rolePair: [string, string] =
    ageGroup === 'child'
      ? ['Siswa SD Harapan', 'Elementary Student']
      : ageGroup === 'elder_woman'
        ? ['Warga Senior', 'Town Grandmother']
        : ageGroup === 'elder_man'
          ? ['Sesepuh Warga', 'Town Grandfather']
          : workBldg.category === 'hospital'
            ? ['Staf Medis Klinik', 'Medical Staff']
            : workBldg.category === 'moto_workshop'
              ? ['Asisten Bengkel Motor', 'Moto Technician']
              : workBldg.category === 'car_garage'
                ? ['Teknisi Bengkel Mobil', 'Auto Technician']
                : workBldg.category === 'school'
                  ? ['Pengajar Sekolah', 'School Staff']
                  : ageGroup === 'teen'
                    ? ['Remaja Kreatif', 'Town Youth']
                    : ['Warga Kota', 'Town Citizen'];

  // Place along sidewalks & central boulevard between x=-34..38, z=-6.5..6.5
  const laneX = -32 + ((idx * 4.7) % 68);
  const laneZ = idx % 3 === 0 ? -5.8 : idx % 3 === 1 ? 5.8 : ((idx % 5) - 2) * 1.4;

  const isElder = ageGroup === 'elder_woman' || ageGroup === 'elder_man';
  const voice: VoiceActorName =
    ageGroup === 'child'
      ? 'Puck'
      : ageGroup === 'elder_man'
        ? 'Charon'
        : isFemale
          ? 'Kore'
          : 'Fenrir';

  return {
    id: `res-${idx + 1}`,
    name: displayName,
    ageGroup,
    roleId: rolePair[0],
    roleEn: rolePair[1],
    homeBuildingId: homeBldg.id,
    workBuildingId: workBldg.id,
    outfit: outfitByRole,
    skinColor: SKIN_TONES[idx % SKIN_TONES.length],
    hairColor: isElder ? HAIR_ELDER[idx % HAIR_ELDER.length] : HAIR_DARK[idx % HAIR_DARK.length],
    primaryColor: SHIRT_COLORS[(idx * 3) % SHIRT_COLORS.length],
    secondaryColor: SECONDARY_COLORS[idx % SECONDARY_COLORS.length],
    accentColor: SHIRT_COLORS[(idx + 4) % SHIRT_COLORS.length],
    accessory:
      ageGroup === 'teen' && idx % 4 === 0
        ? 'headphones'
        : isElder && idx % 2 === 0
          ? 'glasses'
          : outfitByRole === 'mechanic_overall'
            ? 'hat'
            : 'none',
    voiceActor: voice,
    wanderCenter: [laneX, laneZ],
    wanderRadius: 2.8 + (idx % 3) * 0.8,
    greetingId: `Halo! Saya ${displayName} (${rolePair[0]}). Senang bertemu di ${workBldg.nameId}!`,
    greetingEn: `Hi! I'm ${displayName} (${rolePair[1]}). Nice seeing you near ${workBldg.nameEn}!`,
  };
});
