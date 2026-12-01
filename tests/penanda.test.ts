import { expect, test } from "vitest";
import { penandaDipakai, TEMPLATE_BAWAAN, validasiTemplate } from "@/lib/jarkoman/penanda";

test("penandaDipakai hanya mengenali {huruf_kecil}", () => {
  expect(penandaDipakai("Hai {nama_kelas} {} {123} {Nama_Kelas} { topik } {nama_kelas}")).toEqual(["nama_kelas"]);
});

test("validasi menolak penanda tak dikenal dan yang tidak boleh di jenis itu", () => {
  expect(validasiTemplate("h7", "Hai {nama_kelaz}").galat).toEqual([expect.stringContaining("{nama_kelaz}")]);
  expect(validasiTemplate("h7", "Zoom {link_zoom}").galat).toEqual([expect.stringContaining("{link_zoom}")]);
  expect(validasiTemplate("h7", "   ").galat.length).toBe(1);
});

test("validasi melaporkan penanda bawaan yang hilang", () => {
  const teks = TEMPLATE_BAWAAN.pengingat.replace("{link_zoom}", "");
  expect(validasiTemplate("pengingat", teks)).toEqual({ galat: [], hilang: ["link_zoom"] });
});

test("teks bawaan lolos validasi dan h1 sama dengan h7", () => {
  for (const j of ["h7", "h1", "pengingat", "presensi"] as const)
    expect(validasiTemplate(j, TEMPLATE_BAWAAN[j])).toEqual({ galat: [], hilang: [] });
  expect(TEMPLATE_BAWAAN.h1).toBe(TEMPLATE_BAWAAN.h7);
});

test("penanda salah tulis (huruf besar, spasi, strip) ditolak dengan saran ejaan benar", () => {
  for (const salah of ["{Nama_Kelas}", "{ nama_kelas }", "{nama kelas}", "{nama-kelas}"]) {
    const { galat } = validasiTemplate("h7", `Hai ${salah}`);
    expect(galat, salah).toEqual([expect.stringContaining("{nama_kelas}")]);
  }
  expect(validasiTemplate("h7", "Hai {Halo} {}").galat).toEqual([]);
});
