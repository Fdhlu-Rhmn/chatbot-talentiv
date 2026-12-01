# Editor Template Jarkoman — Desain singkat

Tanggal: 27 November 2026 · Status: menunggu persetujuan

## Tujuan

Admin bisa mengubah kalimat keempat template jarkoman (H-7, H-1, Pengingat, Presensi) dari dashboard, tanpa mengubah kode. Variabel tetap terkunci: isinya selalu dari data app.talentiv.id (plus override) atau dihitung otomatis. Admin hanya mengatur kalimat di sekitarnya.

## Sasaran, bukan sasaran, anti-sasaran

- Sasaran: satu template per jenis, berlaku untuk semua kelas. Perubahan langsung terlihat di pratinjau, dashboard, halaman `/k/[id]`, dan cek kelengkapan.
- Bukan sasaran: template berbeda per program atau kelas, riwayat versi, dan variabel baru yang diketik admin.
- Anti-sasaran: variabel salah ketik yang lolos ke teks peserta, dan teks yang berisi data kelas lain.

## Pendekatan

| Pilihan | Untung | Rugi |
|---|---|---|
| **A. Kotak teks + penanda `{...}` (dipilih)** | Sederhana, nyaman di HP, tanpa library baru | Penanda bisa terhapus atau salah ketik, tapi tertangkap saat simpan |
| B. Editor chip (TipTap dsb.) | Variabel tidak bisa rusak | Library baru, rawan di HP, kode banyak |
| C. Form per potongan kalimat | Variabel benar-benar terkunci | Kaku: H-7 jadi sekitar 15 kotak, variabel tidak bisa dipindah |

Pengguna memilih A.

## Desain

**Penanda variabel.** Daftar tetap di kode. Tiap penanda punya label, kategori stabilo, dan jenis jarkoman tempat penanda itu boleh dipakai.

| Penanda | Isi | Boleh di |
|---|---|---|
| `{nama_kelas}`, `{nama_course}` | data kelas | semua |
| `{link_tna}`, `{link_gcal}`, `{link_ical}`, `{link_deck}`, `{link_student_guide}` | data kelas | semua |
| `{tanggal_sesi_perdana}` | tanggal panjang sesi pertama | H-7, H-1 |
| `{sapaan}` | Pagi/Siang/Sore/Malam dari jam kirim | semua |
| `{nomor_sesi}`, `{topik}`, `{tanggal_sesi}`, `{keterangan_hari}` | sesi | Pengingat, Presensi |
| `{link_zoom}`, `{meeting_id}`, `{passcode}`, `{nama_pembicara}`, `{profil_mentor}` | sesi | Pengingat, Presensi |
| `{link_presensi}`, `{jam_tutup_presensi}` | sesi / hitung | Presensi |

Nama akhir penanda menjadi keputusan pembangun, asalkan jelas dalam bahasa Indonesia. `{profil_mentor}` berisi satu baris `* ...` per poin. Kalau kosong, barisnya hilang.

**Penyimpanan.**
- Migrasi `0003_template.sql` membuat tabel `template` (`jenis` PK, `isi` text, `oleh`, `diperbarui_at`), dengan RLS "hanya login".
- Kalau baris suatu jenis tidak ada, sistem memakai **teks bawaan di kode**, yaitu teks brief yang sekarang. H-1 bawaannya sama dengan H-7, tapi bisa diedit terpisah.
- **Kembalikan ke teks asli** menghapus baris itu.

**Render.**
- `renderJarkoman` membaca teks template dan mengganti setiap penanda dengan nilainya. Hasil `bagian` (stabilo) dan `kosong` (cek kelengkapan) tetap seperti sekarang.
- Teks bawaan wajib menghasilkan teks yang **persis sama** dengan render sekarang. Tes yang ada menjadi pengamannya.
- Template ikut dimuat di semua tempat yang memanggil `susunJarkoman`: dashboard, `/k/[id]`, dan dispatch.

**Validasi saat simpan** (di server, bukan hanya di browser):
- Penanda tidak dikenal, atau tidak boleh dipakai di jenis itu, berarti **ditolak**. Pesan error menyebut penandanya.
- Penanda yang ada di teks bawaan tapi hilang dari teks baru memunculkan **peringatan dan konfirmasi**. Kalau admin mengonfirmasi, penyimpanan tetap dilakukan.
- Teks kosong ditolak.

**Halaman.**
- Menu baru **Template** (`/template`).
- Ada tab per jenis. Kiri: kotak teks dengan tombol **Sisipkan variabel** (daftar penanda yang boleh untuk jenis itu). Kanan: pratinjau WA dengan data kelas contoh (jarkoman pertama dari jenis itu) yang berubah sambil mengetik.
- Tombolnya **Simpan** dan **Kembalikan ke teks asli**.
- Di mode demo, simpan mengembalikan pesan "Mode demo".

## Diserahkan ke pembangun

Tata letak detail halaman, nama penanda final, cara penyisipan di posisi kursor, dan bentuk pesan error.
