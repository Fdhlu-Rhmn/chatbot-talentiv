import type { JarkomanTersusun } from "./susun";
import { penandaDipakai, TEMPLATE_BAWAAN } from "./penanda";
import { LABEL_FIELD, type Kategori } from "./template";
import type { Jenis, Status } from "./types";
import { jamTutupPresensi, keteranganHari, sapaan, tanggalPanjang, tanggalPendek } from "./waktu";

export interface Variabel {
  label: string;
  kategori: Kategori;
  nilai: string;
  // api = dari app.talentiv.id, manual = override admin, kosong = perlu dilengkapi, otomatis = dihitung sistem
  sumber: "api" | "manual" | "kosong" | "otomatis";
  entitas?: "kelas" | "sesi";
  entitasId?: string;
  field?: string;
  multiBaris?: boolean;
}

type Def = { token: string; field: string; entitas: "kelas" | "sesi"; kategori: Kategori; multiBaris?: boolean } | { token: string; label: string; kategori: Kategori; hitung: (t: JarkomanTersusun, perdana: Date) => string };

const DEF: Record<Jenis, Def[]> = {
  h7: [
    { token: "nama_kelas", field: "nama", entitas: "kelas", kategori: "kelas" },
    { token: "tanggal_sesi_perdana", label: "Hari, tanggal, jam sesi perdana", kategori: "waktu", hitung: (_, p) => tanggalPanjang(p) },
    { token: "link_tna", field: "linkTna", entitas: "kelas", kategori: "link" },
    { token: "link_gcal", field: "linkGcal", entitas: "kelas", kategori: "link" },
    { token: "link_ical", field: "linkIcal", entitas: "kelas", kategori: "link" },
    { token: "nama_course", field: "namaCourse", entitas: "kelas", kategori: "kelas" },
    { token: "link_deck", field: "linkDeck", entitas: "kelas", kategori: "link" },
    { token: "link_student_guide", field: "linkStudentGuide", entitas: "kelas", kategori: "link" },
  ],
  h1: [],
  pengingat: [
    { token: "sapaan", label: "Sapaan waktu", kategori: "waktu", hitung: (t) => `Selamat ${sapaan(t.kirimAt)}` },
    { token: "topik", field: "topik", entitas: "sesi", kategori: "sesi" },
    { token: "keterangan_hari", label: "Keterangan hari", kategori: "waktu", hitung: (t) => keteranganHari(t.kirimAt, t.sesi!.mulai) },
    { token: "tanggal_sesi", label: "Tanggal dan jam mulai", kategori: "waktu", hitung: (t) => tanggalPendek(t.sesi!.mulai) },
    { token: "link_zoom", field: "zoomLink", entitas: "sesi", kategori: "link" },
    { token: "meeting_id", field: "meetingId", entitas: "sesi", kategori: "link" },
    { token: "passcode", field: "passcode", entitas: "sesi", kategori: "link" },
    { token: "nama_pembicara", field: "mentorNama", entitas: "sesi", kategori: "sesi" },
    { token: "profil_mentor", field: "mentorProfil", entitas: "sesi", kategori: "sesi", multiBaris: true },
  ],
  presensi: [
    { token: "sapaan_kecil", label: "Sapaan waktu", kategori: "waktu", hitung: (t) => `Selamat ${sapaan(t.kirimAt).toLowerCase()}` },
    { token: "nama_kelas", field: "nama", entitas: "kelas", kategori: "kelas" },
    { token: "nomor_sesi", label: "Sesi ke-", kategori: "sesi", hitung: (t) => `Sesi ${t.sesi!.nomor}` },
    { token: "link_presensi", field: "linkPresensi", entitas: "sesi", kategori: "link" },
    { token: "jam_tutup_presensi", label: "Jam tutup presensi", kategori: "waktu", hitung: (t) => `${jamTutupPresensi(t.kirimAt)} WIB` },
  ],
};
DEF.h1 = DEF.h7;

export const jumlahVariabel = (teks: string) => penandaDipakai(teks).length;

// Hanya variabel yang dipakai di template jenis ini yang ditampilkan.
export function daftarVariabel(jenis: Jenis, t: JarkomanTersusun, perdana: Date, teks: string = TEMPLATE_BAWAAN[jenis]): Variabel[] {
  const dipakai = penandaDipakai(teks);
  return DEF[jenis].filter((d) => dipakai.includes(d.token)).map((d) => {
    if ("hitung" in d) return { label: d.label, kategori: d.kategori, nilai: d.hitung(t, perdana), sumber: "otomatis" as const };
    const sumberObj = (d.entitas === "kelas" ? t.sumberKelas : t.sumberSesi) as Record<string, "api" | "manual"> | null;
    const obj = (d.entitas === "kelas" ? t.kelas : t.sesi) as unknown as Record<string, unknown>;
    const mentah = obj?.[d.field];
    const nilai = Array.isArray(mentah) ? mentah.join("\n") : ((mentah as string | null) ?? "");
    const sumber = sumberObj?.[d.field] === "manual" ? "manual" : nilai.trim() === "" ? "kosong" : "api";
    return {
      label: d.field === "mentorProfil" ? "Profil pembicara" : LABEL_FIELD[d.field] ?? d.field,
      kategori: d.kategori, nilai, sumber, entitas: d.entitas,
      entitasId: (obj?.id as string) ?? "", field: d.field, multiBaris: d.multiBaris,
    };
  });
}

export function statusTampil(status: Status, lengkap: boolean, otomasiAktif: boolean): string {
  switch (status) {
    case "terjadwal":
    case "perlu_dilengkapi":
      if (!lengkap) return "Perlu dilengkapi";
      return otomasiAktif ? "Siap kirim" : "Otomasi belum aktif";
    case "notif_terkirim":
      return "Notif terkirim";
    case "sudah_dikirim":
      return "Sudah dikirim";
    case "gagal":
      return "Gagal";
    case "dilewati":
      return "Dilewati";
  }
}
