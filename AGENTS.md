# Standar Wajib Pembuatan & Pengembangan Tema Undanganta

Setiap kali membuat tema baru atau memodifikasi tema yang ada pada project **Undanganta**, wajib mematuhi seluruh standar arsitektur dan animasi berikut:

## 1. Alur Kerja Folder (`undanganta` vs `undanganta-hosting`)
- **Selalu coding di source utama:** `c:\laragon\www\undanganta` (`src/`, `public/templates/<slug>/`).
- **Build & Sinkronisasi:** Jalankan `npm run build` di `c:\laragon\www\undanganta`, lalu salin isi `c:\laragon\www\undanganta\dist\*` ke `c:\laragon\www\undanganta-hosting` agar hasil produksi di hosting selalu sinkron.

## 2. Layout Split-Screen Desktop Sticky (`>= 860px`)
- Seluruh tema wajib membungkus halaman dengan `.inv-layout` (`display: flex; min-height: 100vh; width: 100%;`):
  - **Kolom Kiri (`.desktop-showcase`)**: Tampil pada `@media (min-width: 860px)` dengan `position: sticky; top: 0; height: 100vh; align-self: flex-start;` agar panel kiri **selalu tetap diam (sticky)** saat sisi kanan di-scroll.
  - **Kolom Kanan (`.invite-shell` / `.mobile-stage`)**: Lebar tetap `440px–480px` (`flex: 0 0 480px; margin: 0;` di desktop, `margin: 0 auto;` di mobile).
- **LARANGAN PENTING AGAR STICKY TIDAK RUSAK:**
  - **JANGAN PERNAH** menaruh `overflow-x: hidden` pada elemen `html` (`html, body { overflow-x: hidden }` merusak `position: sticky` di browser!). Gunakan `overflow-x: clip` hanya pada `body` dan pada `section` dalam.
  - **JANGAN** membuat garis border vertikal menerus (`position: fixed` / `::before` / `::after`) dari atas sampai bawah di sepanjang `.invite-shell`.
  - Pastikan `.floating-nav`, `.music-fab`, dan `.autoscroll-fab` pada `@media (min-width: 860px)` diposisikan presisi di dalam kolom kanan (`left: auto; right: 16px–20px;`).

## 3. Standar Wajib 4 Pilar Animasi di Seluruh Tema
Setiap tema (baik yang sudah ada maupun setiap tema baru ke depannya) **wajib** memiliki keempat sistem animasi berikut:
1. **Animasi Elemen Pinggiran / Sudut (`Edge Ornaments` — Muncul & Reverse Saat Scroll):**
   - Setiap `<section>` (termasuk Hero & Closing) wajib memiliki ornamen pinggiran/sudut khas temanya (untaian sulur/bunga gantung di kiri-atas & kanan-atas, serta ornamen budaya/bunga di kiri-bawah & kanan-bawah).
   - Ornamen pinggiran **tidak boleh** diam statis sejak awal, melainkan wajib muncul meluncur/mekar dari tepi luar layar ketika section masuk viewport (`body:not(.locked) .edge-in` via `IntersectionObserver`), bergerak halus mengikuti *scroll parallax*, dan menarik diri kembali ke tepi (*reverse*) saat section keluar layar.
2. **Animasi Elemen Multi-Arah (Kiri, Kanan, Atas, Bawah, Bloom):**
   - Gunakan atribut `[data-anim]` dengan variasi arah: `left`, `right`, `top`, `bottom`, `diag-bl`, `diag-br`, `bloom`, dan `spin-bloom` disertai *stagger delay* (`dataset.stagger`), serta gerak lembut (*ambient sway/float*) pada ornamen sudut atas, bawah, kiri, dan kanan.
2. **Animasi Card Mewah (Sheen + Hover Lift):**
   - Seluruh komponen kartu (`.person-card`, `.event-card`, `.story-node`, `.gift-card`, `.rsvp-card`, `.quote-card`, `.cd-tile`) wajib memiliki efek kilau diagonal (`::before` / `::after` *sheen sweep*) saat masuk layar maupun `:hover`, serta efek angkat halus (`transform: translateY(-4px)`).
3. **Animasi Reverse Saat Scroll Naik & Turun (`Reversible IntersectionObserver`):**
   - `IntersectionObserver` **wajib** menambahkan class aktif (`.in-view` / `.card-in`) saat elemen masuk viewport **DAN menghapus class tersebut** (`entry.target.style.transitionDelay = '0ms'; entry.target.classList.remove(...)`) pada blok `else` ketika elemen keluar viewport, sehingga animasi selalu berputar masuk dan *reverse* secara mulus baik saat di-scroll ke bawah maupun kembali ke atas.
