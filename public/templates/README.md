# Folder Template Undangan Custom (`templates/`)

Folder ini disiapkan kosong untuk tempat Anda menaruh desain template undangan custom buatan Anda sendiri.

## Cara Menambahkan Tema Undangan Baru ke Katalog
1. Buat subfolder baru di dalam `templates/`, misalnya:
   - `templates/tema-01/index.html`
   - `templates/tema-01/thumb.jpg` *(opsional, gambar cover untuk kartu katalog)*
2. Buka file [`../js/themes-data.js`](../js/themes-data.js) lalu tambahkan data tema Anda ke dalam array `themes`:
   ```js
   {
     id: "TM-01",
     title: "Nama Tema Anda",
     category: "Floral Romantic",
     badge: "TERBARU",
     price: "Rp 99K",
     rating: "5.0",
     tags: ["Floral", "Amplop Digital", "Musik"],
     thumbnail: "templates/tema-01/thumb.jpg",
     previewUrl: "templates/tema-01/index.html",
     featured: true
   }
   ```
3. Simpan file — kartu tema beserta fitur **Live Preview Modal (Mobile / Tablet / Desktop)** dan tombol **Pesan via WhatsApp** otomatis langsung aktif!
