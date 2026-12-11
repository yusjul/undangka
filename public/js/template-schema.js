/**
 * UNDANGKA — SKEMA FORM PER TEMA (ALL 8 TEMPLATES)
 * Dipakai bersama oleh /admin (mengisi & menyesuaikan jumlah form acara, amplop, kado,
 * mempelai, dan video) dan client-bridge.js (mengganti teks bawaan tema dengan data klien).
 */
window.UNDANGKA_TEMPLATE_SCHEMA = {
  "bugis-obsidian": {
    label: "Bugis Obsidian Gold",
    media: { coverVideo: true, galleryVideos: true },
    couple: {
      groomShort: "Fadhil",
      brideShort: "Alya",
      groomFull: "Fadhil Pratama, S.T.",
      groomParents: "Putra Pertama dari Bapak Ir. H. Darmawan & Ibu Hj. Siti Rahma",
      groomIg: "@fadhil.pratama",
      brideFull: "Alya Ramadhani, S.Ars.",
      brideParents: "Putri Kedua dari Bapak H. Ahmad Syarif & Ibu Hj. Nurhayati",
      brideIg: "@alya.ramadhani"
    },
    events: [
      { title: "Mappacci", date: "Jumat, 23 Juli 2027", time: "19.30 WITA – Selesai", venue: "Kediaman Mempelai Wanita", addr: "Jl. Metro Tanjung Bunga, Kota Makassar", maps: "https://maps.google.com/?q=The+Rinra+Makassar" },
      { title: "Akad Nikah", date: "Sabtu, 24 Juli 2027", time: "08.30 – 10.30 WITA", venue: "The Rinra Makassar", addr: "Jl. Metro Tanjung Bunga No. 2, Makassar", maps: "https://maps.google.com/?q=The+Rinra+Makassar" },
      { title: "Resepsi", date: "Sabtu, 24 Juli 2027", time: "11.00 – 15.00 WITA", venue: "Ballroom The Rinra Makassar", addr: "Jl. Metro Tanjung Bunga No. 2, Makassar", maps: "https://maps.google.com/?q=The+Rinra+Makassar" }
    ],
    banks: [
      { name: "BANK BCA", number: "7840 9921 45", holder: "Fadhil Pratama" },
      { name: "BANK MANDIRI", number: "1520 0884 7120", holder: "Alya Ramadhani" }
    ],
    giftAddress: "Jl. Metro Tanjung Bunga No. 2, Kec. Tamalate, Kota Makassar, Sulawesi Selatan 90224"
  },

  "mocha-atelier": {
    label: "Mocha Atelier",
    media: { coverVideo: false, galleryVideos: true },
    couple: {
      groomShort: "Rafka",
      brideShort: "Nabila",
      groomFull: "Rafka Pratama",
      groomParents: "Putra Pertama dari Bpk. H. Hendra Wijaya & Ibu Hj. Ratna Sari",
      groomIg: "@rafkapratama",
      brideFull: "Nabila Ayudia",
      brideParents: "Putri Kedua dari Bpk. Ir. Darmawan & Ibu Dra. Laila Kusuma",
      brideIg: "@nabilaayudia"
    },
    events: [
      {
        title: "Akad Nikah", date: "Sabtu, 27 Februari 2027", time: "08.30 – 10.30 WIB",
        venue: "The Glasshouse Atelier", addr: "Jl. Ir. H. Juanda No. 118, Bandung",
        maps: "https://maps.google.com/?q=Jl.+Ir.+H.+Juanda+Bandung",
        dateSplit: { day: "27", weekday: "Sabtu", monthYear: "Februari 2027" }
      },
      {
        title: "Reception", date: "Sabtu, 27 Februari 2027", time: "11.30 – 14.30 WIB",
        venue: "Grand Conservatory Hall", addr: "Jl. Ir. H. Juanda No. 118, Bandung",
        maps: "https://maps.google.com/?q=Jl.+Ir.+H.+Juanda+Bandung",
        dateSplit: { day: "27", weekday: "Sabtu", monthYear: "Februari 2027" }
      }
    ],
    banks: [
      { name: "BANK BCA", number: "7840 2918 55", holder: "Rafka Pratama" },
      { name: "MANDIRI", number: "1310 0482 9910", holder: "Nabila Ayudia" }
    ],
    giftAddress: "Cluster Dago Pakar Resort Blok C-14, Kec. Cimenyan, Kab. Bandung, Jawa Barat 40198"
  },

  "adat-bugis": {
    label: "Adat Bugis",
    media: { coverVideo: false, galleryVideos: false },
    couple: {
      groomShort: "Raka",
      brideShort: "Aulia",
      groomFull: "Andi Raka Pratama, S.T.",
      groomParents: "Putra Pertama dari Bapak H. Andi Makkasau & Ibu Hj. St. Rahmawati",
      groomIg: "@andiraka.pratama",
      brideFull: "Besse Aulia Putri, S.Ked.",
      brideParents: "Putri Kedua dari Bapak H. Muh. Yusuf & Ibu Hj. Andi Nurhayati",
      brideIg: "@besseaulia.p"
    },
    events: [
      { title: "Malam Mappacci", date: "Jumat, 27 November 2026", time: "19.30 WITA", venue: "Kediaman Mempelai Wanita", addr: "Jl. Penghibur No. 48, Pantai Losari, Makassar", maps: "https://maps.google.com/?q=Pantai+Losari+Makassar" },
      { title: "Akad Nikah", date: "Sabtu, 28 November 2026", time: "09.00 WITA", venue: "Masjid Al-Markaz Al-Islami", addr: "Jl. Masjid Raya No. 57, Bontoala, Makassar", maps: "https://maps.google.com/?q=Masjid+Al-Markaz+Al-Islami+Makassar" },
      { title: "Resepsi Pernikahan", date: "Sabtu, 28 November 2026", time: "11.30 – 16.00 WITA", venue: "The Rinra Ballroom Makassar", addr: "Jl. Metro Tanjung Bunga No. 2, Makassar", maps: "https://maps.google.com/?q=The+Rinra+Makassar" }
    ],
    banks: [
      { name: "Bank Central Asia (BCA)", number: "8824 0012 3456", holder: "Andi Raka Pratama" },
      { name: "Bank Sulselbar", number: "1302 0100 8899", holder: "Besse Aulia Putri" }
    ],
    giftAddress: "Jl. Penghibur No. 48, Pantai Losari, Kota Makassar, Sulawesi Selatan 90112"
  },

  "adat-jawa": {
    label: "Adat Jawa",
    media: { coverVideo: false, galleryVideos: false },
    couple: {
      groomShort: "Arjuna",
      brideShort: "Sekar",
      groomFull: "R.M. Arjuna Wiratama, S.Ars.",
      groomParents: "Putra Pertama dari Bapak H. Bambang Suryoatmojo & Ibu Hj. Retno Wulandari",
      groomIg: "@arjunawiratama",
      brideFull: "dr. R.A. Sekar Ayuningtyas",
      brideParents: "Putri Kedua dari Bapak dr. H. Hendra Kusuma, Sp.PD & Ibu Hj. Sri Maharani",
      brideIg: "@sekarayuningtyas"
    },
    events: [
      { title: "Akad Nikah & Panggih Adat", date: "Minggu, 24 Januari 2027", time: "08.00 – 10.30 WIB", venue: "Pendopo Agung Royal Ambarrukmo", addr: "Jl. Laksda Adisucipto No. 81, Yogyakarta", maps: "https://maps.google.com/?q=Pendopo+Agung+Royal+Ambarrukmo+Yogyakarta", join: ", " },
      { title: "Resepsi Pernikahan", date: "Minggu, 24 Januari 2027", time: "11.00 – 14.00 WIB", venue: "Kasultanan Ballroom, Royal Ambarrukmo", addr: "Jl. Laksda Adisucipto No. 81, Yogyakarta", maps: "https://maps.google.com/?q=Royal+Ambarrukmo+Yogyakarta", join: ", " }
    ],
    banks: [
      { name: "BANK CENTRAL ASIA (BCA)", number: "4560 8821 94", holder: "R.M. Arjuna Wiratama" },
      { name: "BANK MANDIRI", number: "1370 0219 4810", holder: "Sekar Ayuningtyas" }
    ],
    giftAddress: "Jl. Laksda Adisucipto No. 81, Caturtunggal, Depok, Sleman, DI Yogyakarta 55281"
  },

  "adat-makassar": {
    label: "Adat Makassar",
    media: { coverVideo: false, galleryVideos: false },
    couple: {
      groomShort: "Karaeng Reza",
      brideShort: "Daeng Nadia",
      groomFull: "dr. Andi Reza Pahlevi Karaeng Tinggi, Sp.PD",
      groomParents: "Putra Pertama dari Bapak H. Andi Mallombassang Karaeng Tinggi & Ibu Hj. Siti Aminah Daeng Ngugi",
      groomIg: "@karaeng.reza",
      brideFull: "Siti Nadia Maharani Daeng Kebo, S.Ars., M.Des.",
      brideParents: "Putri Bungsu dari Bapak H. Muh. Ridwan Daeng Mattawang & Ibu Hj. Nurhayati Karaeng Jinne",
      brideIg: "@daeng.nadia"
    },
    events: [
      { title: "Malam Akkorontigi", date: "Sabtu, 19 Desember 2026", time: "19.30 WITA", venue: "Kediaman Mempelai Wanita", addr: "Jl. Sultan Alauddin No. 88, Kota Makassar", maps: "https://maps.google.com/?q=Jl.+Sultan+Alauddin+Makassar", join: " · " },
      { title: "Akad Nikah Suci", date: "Minggu, 20 Desember 2026", time: "09.00 WITA", venue: "Masjid Kubah 99 Asmaul Husna", addr: "Kawasan CPI Losari, Kota Makassar", maps: "https://maps.google.com/?q=Masjid+99+Kubah+Makassar", join: " · " },
      { title: "Resepsi (Appabattu)", date: "Minggu, 20 Desember 2026", time: "11.00 WITA", venue: "UpperHills Convention Hall", addr: "Jl. Metro Tanjung Bunga, Kota Makassar", maps: "https://maps.google.com/?q=UpperHills+Convention+Hall+Makassar", join: " · " }
    ],
    banks: [
      { name: "BANK MANDIRI · PASSOLO'", number: "1520 0988 7721 4", holder: "dr. Andi Reza Pahlevi Karaeng Tinggi" },
      { name: "BANK SULSELBAR · MAKASSAR", number: "0130 2026 8891 0", holder: "Siti Nadia Maharani Daeng Kebo" }
    ],
    giftAddress: "Jl. Sultan Alauddin No. 88, Kec. Tamalate, Kota Makassar, Sulawesi Selatan 90221"
  },

  "enchanted-garden": {
    label: "Enchanted Garden",
    media: { coverVideo: false, galleryVideos: false },
    couple: {
      groomShort: "Keenan",
      brideShort: "Clarissa",
      groomFull: "dr. Keenan Alvaro Wijaya, Sp.JP",
      groomParents: "Putra Pertama dari Bapak Ir. Hendra Wijaya & Ibu Dra. Sofia Kartika",
      groomIg: "@keenan.alvaro",
      brideFull: "Clarissa Maharani Putri, S.Ars., M.Des.",
      brideParents: "Putri Bungsu dari Bapak Prof. Dr. Arman Syahputra & Ibu Hj. Nadia Lestari",
      brideIg: "@clarissa.maharani"
    },
    events: [
      { title: "Akad Nikah", date: "Minggu, 14 Desember 2026", time: "09.00 WITA", venue: "The Glasshouse Pavilion — Claro Hotel", addr: "Jl. A. P. Pettarani No. 3, Makassar", maps: "https://maps.google.com/?q=Claro+Hotel+Makassar" },
      { title: "Resepsi & Garden Dinner", date: "Minggu, 14 Desember 2026", time: "18.30 – 21.30 WITA", venue: "The UpperHills Conservatory Hall", addr: "Jl. Metro Tanjung Bunga, Makassar", maps: "https://maps.google.com/?q=UpperHills+Makassar" }
    ],
    banks: [
      { name: "Bank Central Asia (BCA)", number: "7710 8824 9901", holder: "Keenan Alvaro Wijaya" },
      { name: "Bank Mandiri", number: "1520 0988 1234", holder: "Clarissa Maharani Putri" }
    ],
    giftAddress: "Jl. A. P. Pettarani No. 3, Kec. Panakkukang, Kota Makassar, Sulawesi Selatan 90222"
  },

  "phinisi-pink": {
    label: "Phinisi Pink",
    media: { coverVideo: false, galleryVideos: false },
    couple: {
      groomShort: "Ardi",
      brideShort: "Sitti",
      groomFull: "Andi Ardiansyah, S.T.",
      groomParents: "Putra pertama dari Bapak H. Andi Mappatoba & Ibu Hj. St. Nurhayati",
      groomIg: "@ardi.mappatoba",
      brideFull: "Sitti Aulia Rahma, S.E.",
      brideParents: "Putri bungsu dari Bapak Drs. H. Syamsuddin & Ibu Hj. Rahmawati",
      brideIg: "@sittiaulia.r"
    },
    events: [
      { title: "Mappacci & Akad Nikah", date: "Minggu, 24 Januari 2027", time: "09.00 – 10.30 WITA", venue: "Masjid 99 Kubah", addr: "Kawasan CPI Pantai Losari, Makassar", maps: "https://maps.google.com/?q=Masjid+99+Kubah+Makassar", join: ", " },
      { title: "Resepsi Phinisi", date: "Minggu, 24 Januari 2027", time: "11.00 – 15.00 WITA", venue: "Phinisi Ballroom, Hotel Claro Makassar", addr: "Jl. A. P. Pettarani No. 3", maps: "https://maps.google.com/?q=Hotel+Claro+Makassar", join: ", " }
    ],
    banks: [
      { name: "BANK SYARIAH INDONESIA", number: "7190 4428 15", holder: "Andi Ardiansyah" },
      { name: "BANK CENTRAL ASIA", number: "8824 1903 77", holder: "Sitti Aulia Rahma" }
    ],
    giftAddress: "Jl. A. P. Pettarani No. 3, Kec. Panakkukang, Kota Makassar, Sulawesi Selatan 90222"
  },

  "royal-andalusia": {
    label: "Royal Andalusia",
    media: { coverVideo: false, galleryVideos: false },
    couple: {
      groomShort: "Zayd",
      brideShort: "Nabila",
      groomFull: "dr. Zayd Al-Mansur, M.Kes.",
      groomParents: "Putra pertama dari Bapak H. Irfan Al-Mansur & Ibu Hj. Salma Rahayu",
      groomIg: "@zaydalmansur",
      brideFull: "Nabila Zahra, S.Ars.",
      brideParents: "Putri kedua dari Bapak Drs. H. Farid Hakim & Ibu Hj. Aisyah Putri",
      brideIg: "@nabilazahra.ars"
    },
    events: [
      { title: "Akad Nikah", date: "Sabtu, 16 Januari 2027", time: "08.30 – 10.30 WITA", venue: "Masjid Raya Al-Markaz Al-Islami", addr: "Jl. Masjid Raya No. 57, Makassar", maps: "https://maps.google.com/?q=Masjid+Al-Markaz+Al-Islami+Makassar", join: ", " },
      { title: "Walimatul Ursy", date: "Sabtu, 16 Januari 2027", time: "11.00 – 15.00 WITA", venue: "Andalusia Ballroom, The Rinra Hotel", addr: "Jl. Metro Tanjung Bunga, Makassar", maps: "https://maps.google.com/?q=The+Rinra+Makassar", join: ", " }
    ],
    banks: [
      { name: "BANK SYARIAH INDONESIA", number: "7204 8819 52", holder: "Zayd Al-Mansur" },
      { name: "BANK MANDIRI", number: "1520 0194 7812", holder: "Nabila Zahra" }
    ],
    giftAddress: "Jl. Masjid Raya No. 57, Kec. Bontoala, Kota Makassar, Sulawesi Selatan 90156"
  }
};
