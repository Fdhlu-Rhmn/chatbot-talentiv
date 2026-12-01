import type { Kategori, KonteksRender } from "./template";
import type { Jenis } from "./types";
import { jamTutupPresensi, keteranganHari, sapaan, tanggalPanjang, tanggalPendek } from "./waktu";

// Penanda variabel di teks template, misalnya {nama_kelas}. Isinya selalu dari data (app + override) atau dihitung sistem;
// admin hanya mengatur kalimat di sekitarnya.
export interface Penanda {
  nama: string;
  label: string;
  kategori: Kategori;
  jenis: Jenis[];
  field?: string; // kunci LABEL_FIELD untuk daftar "kosong"
  nilai: (ctx: KonteksRender) => string | null;
  baris?: (ctx: KonteksRender) => string[]; // hanya profil_mentor: satu baris per poin
}

const SEMUA: Jenis[] = ["h7", "h1", "pengingat", "presensi"];
const AWAL: Jenis[] = ["h7", "h1"];
const SESI: Jenis[] = ["pengingat", "presensi"];

export const PENANDA: Penanda[] = [
  { nama: "nama_kelas", label: "Nama kelas", kategori: "kelas", jenis: SEMUA, field: "nama", nilai: (c) => c.kelas.nama },
  { nama: "nama_course", label: "Nama course di LMS", kategori: "kelas", jenis: SEMUA, field: "namaCourse", nilai: (c) => c.kelas.namaCourse },
  { nama: "link_tna", label: "Link TNA", kategori: "link", jenis: SEMUA, field: "linkTna", nilai: (c) => c.kelas.linkTna },
  { nama: "link_gcal", label: "Link GCal", kategori: "link", jenis: SEMUA, field: "linkGcal", nilai: (c) => c.kelas.linkGcal },
  { nama: "link_ical", label: "Link iCal", kategori: "link", jenis: SEMUA, field: "linkIcal", nilai: (c) => c.kelas.linkIcal },
  { nama: "link_deck", label: "Deck Onboarding", kategori: "link", jenis: SEMUA, field: "linkDeck", nilai: (c) => c.kelas.linkDeck },
  { nama: "link_student_guide", label: "Student Guide", kategori: "link", jenis: SEMUA, field: "linkStudentGuide", nilai: (c) => c.kelas.linkStudentGuide },
  { nama: "tanggal_sesi_perdana", label: "Hari, tanggal, jam sesi perdana", kategori: "waktu", jenis: AWAL, nilai: (c) => tanggalPanjang(c.perdana.mulai) },
  { nama: "sapaan", label: "Sapaan (Pagi/Siang/Sore/Malam)", kategori: "waktu", jenis: SEMUA, nilai: (c) => sapaan(c.kirimAt) },
  { nama: "sapaan_kecil", label: "Sapaan huruf kecil (pagi/siang/…)", kategori: "waktu", jenis: SEMUA, nilai: (c) => sapaan(c.kirimAt).toLowerCase() },
  { nama: "nomor_sesi", label: "Nomor sesi", kategori: "sesi", jenis: SESI, nilai: (c) => (c.sesi ? String(c.sesi.nomor) : null) },
  { nama: "topik", label: "Topik sesi", kategori: "sesi", jenis: SESI, field: "topik", nilai: (c) => c.sesi?.topik ?? null },
  { nama: "tanggal_sesi", label: "Tanggal dan jam mulai sesi", kategori: "waktu", jenis: SESI, nilai: (c) => (c.sesi ? tanggalPendek(c.sesi.mulai) : null) },
  { nama: "keterangan_hari", label: "Keterangan hari (malam ini/besok pagi)", kategori: "waktu", jenis: SESI, nilai: (c) => (c.sesi ? keteranganHari(c.kirimAt, c.sesi.mulai) : null) },
  { nama: "link_zoom", label: "Link Zoom", kategori: "link", jenis: SESI, field: "zoomLink", nilai: (c) => c.sesi?.zoomLink ?? null },
  { nama: "meeting_id", label: "Meeting ID", kategori: "link", jenis: SESI, field: "meetingId", nilai: (c) => c.sesi?.meetingId ?? null },
  { nama: "passcode", label: "Passcode", kategori: "link", jenis: SESI, field: "passcode", nilai: (c) => c.sesi?.passcode ?? null },
  { nama: "nama_pembicara", label: "Nama pembicara", kategori: "sesi", jenis: SESI, field: "mentorNama", nilai: (c) => c.sesi?.mentorNama ?? null },
  {
    nama: "profil_mentor", label: "Profil pembicara (satu baris per poin)", kategori: "sesi", jenis: SESI,
    nilai: () => null, baris: (c) => (c.sesi?.mentorProfil ?? []).map((b) => `* ${b}`),
  },
  { nama: "link_presensi", label: "Link presensi", kategori: "link", jenis: ["presensi"], field: "linkPresensi", nilai: (c) => c.sesi?.linkPresensi ?? null },
  { nama: "jam_tutup_presensi", label: "Jam tutup presensi", kategori: "waktu", jenis: ["presensi"], nilai: (c) => jamTutupPresensi(c.kirimAt) },
];

export const cariPenanda = (nama: string) => PENANDA.find((p) => p.nama === nama);

// Hanya {huruf_kecil_dan_garis_bawah} yang dianggap penanda; kurung kurawal lain tetap teks biasa.
export const RE_PENANDA = /\{([a-z_]+)\}/g;

export function penandaDipakai(teks: string): string[] {
  return [...new Set([...teks.matchAll(RE_PENANDA)].map((m) => m[1]))];
}

const H7 =
  "Halo rekan-rekan, Selamat datang di {nama_kelas}! 👋🏻\n\n" +
  "📅 Sesi Perdana akan dilaksanakan pada: {tanggal_sesi_perdana}\n\n" +
  "Sebelum kelas dimulai, mohon ikuti langkah-langkah di bawah ini.\n📝 Mengisi Training Need Analysis (TNA)\n{link_tna}\n\n" +
  "📅 Subscribe Google Calendar\n* GCal (Windows/Android): {link_gcal}\n* iCal (Apple): {link_ical}\n\n" +
  '💻 Akses LMS Talentiv\nLogin https://edu.talentiv.id/ menggunakan email yang digunakan ketika melakukan pendaftaran, klik "Courses", lalu klik {nama_course}\n\n' +
  "📚 Panduan Peserta:\n* Deck Onboarding: {link_deck}\n* Student Guide: {link_student_guide}\n" +
  "❓ FAQ Peserta\nMasih bingung? Silakan cek informasi di FAQ Peserta terlebih dahulu. Jika belum tersedia, silakan tanyakan kepada admin 😊\nhttps://intip.in/FAQPeserta\n\n" +
  "📌 Link Zoom akan dibagikan di grup menjelang kelas dimulai.\n\n" +
  "Sampai jumpa di sesi perdana! Semangat belajar dan sampai bertemu di kelas! 🚀📚";

export const TEMPLATE_BAWAAN: Record<Jenis, string> = {
  h7: H7,
  h1: H7,
  pengingat:
    "Selamat {sapaan}✨\n\n" +
    "Tania ingin mengingatkan rekan-rekan, bahwa kelas {topik} akan dilaksanakan {keterangan_hari} {tanggal_sesi} - selesai melalui Zoom Meeting. Berikut adalah link Zoom untuk kelas sesi {nomor_sesi} kita:\n" +
    "{link_zoom}\n\n" +
    "Meeting ID: {meeting_id}\nPasscode: {passcode}\n\n" +
    "👤 Pembicara: *{nama_pembicara}*\n{profil_mentor}\n\n" +
    "Jangan lupa mempersiapkan pertanyaan-pertanyaan yang ingin ditanyakan ya…\nSee you!! 💫",
  presensi:
    "Selamat {sapaan_kecil}, rekan-rekan!\n\n" +
    "Terima kasih sudah berpartisipasi pada kelas {nama_kelas} Sesi {nomor_sesi} 🙌\nSilakan mengisi presensi dan feedback melalui link berikut:\n🔗 {link_presensi}\n\n" +
    "⏰ Presensi akan ditutup pukul {jam_tutup_presensi} WIB, jadi pastikan untuk mengisinya tepat waktu ya!\n\n" +
    "📝 Notes: Mohon mengisi presensi menggunakan nama lengkap sesuai data pendaftaran, karena nama pada presensi akan digunakan sebagai acuan dalam penerbitan sertifikat.\n\n" +
    "Semangat & sukses selalu! ✨",
};

const NAMA_JENIS: Record<Jenis, string> = { h7: "H-7", h1: "H-1", pengingat: "Pengingat", presensi: "Presensi" };

// galat = harus diperbaiki sebelum simpan; hilang = penanda bawaan yang dihapus (perlu konfirmasi admin).
export function validasiTemplate(jenis: Jenis, teks: string): { galat: string[]; hilang: string[] } {
  if (!teks.trim()) return { galat: ["Teks template tidak boleh kosong"], hilang: [] };
  const dipakai = penandaDipakai(teks);
  const galat = dipakai.flatMap((n) => {
    const p = cariPenanda(n);
    if (!p) return [`Variabel {${n}} tidak dikenal`];
    if (!p.jenis.includes(jenis)) return [`Variabel {${n}} tidak bisa dipakai di ${NAMA_JENIS[jenis]}`];
    return [];
  });
  // Penanda yang hampir benar ({Nama_Kelas}, { nama_kelas }, {nama-kelas}) tidak dikenali sebagai penanda,
  // jadi akan terkirim apa adanya ke peserta. Tolak dan sarankan ejaan yang benar.
  for (const m of teks.matchAll(/\{([^{}\n]{1,40})\}/g)) {
    const rapi = m[1].trim().toLowerCase().replace(/[\s-]+/g, "_");
    if (m[1] !== rapi && cariPenanda(rapi)) galat.push(`Tulis {${rapi}} (huruf kecil, tanpa spasi), bukan ${m[0]}`);
  }
  const hilang = penandaDipakai(TEMPLATE_BAWAAN[jenis]).filter((n) => !dipakai.includes(n));
  return { galat, hilang };
}
