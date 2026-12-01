import type { Jenis, Kelas, Sesi } from "./types";
import { cariPenanda, RE_PENANDA, TEMPLATE_BAWAAN } from "./penanda";

export type Kategori = "kelas" | "waktu" | "link" | "sesi";
export interface Bagian {
  teks: string;
  kategori?: Kategori;
}
export interface HasilRender {
  teks: string;
  bagian: Bagian[];
  kosong: string[];
}
export interface KonteksRender {
  kelas: Kelas;
  sesi: Sesi | null;
  perdana: Sesi;
  kirimAt: Date;
}

export const LABEL_FIELD: Record<string, string> = {
  nama: "Nama kelas",
  namaCourse: "Nama course di LMS",
  linkTna: "Link TNA",
  linkGcal: "Link GCal",
  linkIcal: "Link iCal",
  linkDeck: "Deck Onboarding",
  linkStudentGuide: "Student Guide",
  topik: "Topik sesi",
  zoomLink: "Link Zoom",
  meetingId: "Meeting ID",
  passcode: "Passcode",
  mentorNama: "Nama pembicara",
  linkPresensi: "Link presensi",
};

class Penyusun {
  bagian: Bagian[] = [];
  kosong: string[] = [];
  t(teks: string) {
    this.bagian.push({ teks });
    return this;
  }
  v(nilai: string | null | undefined, kategori: Kategori, field?: string) {
    if (nilai === null || nilai === undefined || nilai.trim() === "") {
      const label = field ? LABEL_FIELD[field] ?? field : "Data";
      if (!this.kosong.includes(label)) this.kosong.push(label);
      this.bagian.push({ teks: `[${label} belum diisi]`, kategori });
    } else {
      this.bagian.push({ teks: nilai, kategori });
    }
    return this;
  }
  hasil(): HasilRender {
    return { teks: this.bagian.map((b) => b.teks).join(""), bagian: this.bagian, kosong: this.kosong };
  }
}

// Susun teks dari template: teks biasa apa adanya, {penanda} diganti nilainya dari data.
export function renderJarkoman(jenis: Jenis, ctx: KonteksRender, teks: string = TEMPLATE_BAWAAN[jenis]): HasilRender {
  const p = new Penyusun();
  let pos = 0;
  for (const m of teks.matchAll(RE_PENANDA)) {
    if (m.index > pos) p.t(teks.slice(pos, m.index));
    pos = m.index + m[0].length;
    const def = cariPenanda(m[1]);
    if (!def) {
      p.t(m[0]); // bukan penanda yang dikenal: tetap teks biasa
      continue;
    }
    const boleh = def.jenis.includes(jenis);
    if (def.baris) {
      const baris = boleh ? def.baris(ctx) : [];
      if (!baris.length) {
        // Tidak ada isi: buang barisnya, termasuk baris baru sebelum penanda.
        const akhir = p.bagian[p.bagian.length - 1];
        if (akhir && !akhir.kategori && akhir.teks.endsWith("\n")) akhir.teks = akhir.teks.slice(0, -1);
        continue;
      }
      baris.forEach((b, i) => {
        if (i) p.t("\n");
        p.v(b, def.kategori);
      });
      continue;
    }
    p.v(boleh ? def.nilai(ctx) : null, def.kategori, def.field ?? def.label);
  }
  if (pos < teks.length) p.t(teks.slice(pos));
  return p.hasil();
}
