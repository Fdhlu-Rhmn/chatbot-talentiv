"use client";
import { useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

export interface OpsiFilter {
  nama: "season" | "program" | "batch" | "jenis";
  label: string;
  nilai: string;
  opsi: { value: string; label: string }[];
}

// Ubah satu filter = buang filter turunannya dan pilihan jarkoman.
const TURUNAN: Record<OpsiFilter["nama"], string[]> = {
  season: ["program", "batch", "j", "hal"],
  program: ["batch", "j", "hal"],
  batch: ["j", "hal"],
  jenis: ["j", "hal"],
};

export function Filter({ filter, ringkas = false }: { filter: OpsiFilter[]; ringkas?: boolean }) {
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  const [pending, start] = useTransition();

  function ubah(nama: OpsiFilter["nama"], nilai: string) {
    const q = new URLSearchParams(sp.toString());
    if (nilai) q.set(nama, nilai);
    else q.delete(nama);
    TURUNAN[nama].forEach((k) => q.delete(k));
    start(() => router.push(`${path}?${q.toString()}`, { scroll: !ringkas }));
  }

  return (
    <div className={`grid grid-cols-2 gap-3 transition-opacity ${ringkas ? "sm:max-w-xl" : "lg:grid-cols-4"} ${pending ? "opacity-60" : ""}`}>
      {filter.map((f) => (
        <label key={f.nama} className="text-xs font-semibold text-ink-muted">
          {f.label}
          <select value={f.nilai} onChange={(e) => ubah(f.nama, e.target.value)}
            className="mt-1 w-full rounded-xl border border-garis bg-kartu px-3 py-2 text-sm font-normal text-ink focus-visible:outline-2 focus-visible:outline-cta">
            {f.opsi.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </label>
      ))}
      {pending && <p aria-busy="true" role="status" className="col-span-full text-xs text-ink-muted">Memuat data…</p>}
    </div>
  );
}
