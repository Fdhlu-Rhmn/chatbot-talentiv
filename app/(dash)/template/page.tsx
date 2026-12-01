import Link from "next/link";
import { EditorTemplate } from "@/components/EditorTemplate";
import { JudulHalaman } from "@/components/ui";
import { muatDashboard } from "@/lib/data";
import { TEMPLATE_BAWAAN } from "@/lib/jarkoman/penanda";
import { LABEL_JENIS, susunJarkoman, teksTemplate } from "@/lib/jarkoman/susun";
import type { Jenis } from "@/lib/jarkoman/types";

export const dynamic = "force-dynamic";

const URUTAN: Jenis[] = ["h7", "h1", "pengingat", "presensi"];

export default async function Template({ searchParams }: { searchParams: Promise<{ jenis?: string }> }) {
  const { jenis: q } = await searchParams;
  const jenis = URUTAN.find((j) => j === q) ?? "h7";
  const data = await muatDashboard();

  // Pratinjau memakai jarkoman pertama dari jenis ini yang datanya bisa disusun.
  let contoh = null;
  for (const j of data.jarkoman.filter((x) => x.jenis === jenis)) {
    const t = susunJarkoman(data, j);
    if (!t) continue;
    const perdana = data.sesi.filter((s) => s.kelasId === j.kelasId).sort((a, b) => a.nomor - b.nomor)[0];
    contoh = { kelas: t.kelas, sesi: t.sesi, perdana, kirimAt: t.kirimAt };
    break;
  }

  return (
    <div className="space-y-6">
      <JudulHalaman atas="Berlaku untuk semua kelas" judul="Template Jarkoman" />
      <nav aria-label="Jenis template" className="flex flex-wrap gap-2">
        {URUTAN.map((j) => (
          <Link key={j} href={`/template?jenis=${j}`} aria-current={j === jenis ? "page" : undefined}
            className={`rounded-xl px-3 py-2 text-sm ${j === jenis ? "bg-samping font-semibold text-white" : "border border-garis bg-kartu hover:bg-latar"}`}>
            {LABEL_JENIS[j]}
            {data.template[j] !== undefined && <span className="ml-1 text-xs opacity-70">· diubah</span>}
          </Link>
        ))}
      </nav>
      <EditorTemplate key={jenis} jenis={jenis} awal={teksTemplate(data, jenis)} bawaan={TEMPLATE_BAWAAN[jenis]}
        diedit={data.template[jenis] !== undefined} contoh={contoh} />
    </div>
  );
}
