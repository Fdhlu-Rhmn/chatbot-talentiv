"use client";
import { useRef, useState, useTransition } from "react";
import { kembalikanTemplate, simpanTemplate } from "@/app/(dash)/actions";
import { PENANDA, validasiTemplate } from "@/lib/jarkoman/penanda";
import { renderJarkoman, type KonteksRender } from "@/lib/jarkoman/template";
import type { Jenis } from "@/lib/jarkoman/types";
import { PratinjauWA } from "./PratinjauWA";
import { Kartu } from "./ui";

export function EditorTemplate({ jenis, awal, bawaan, diedit, contoh }: {
  jenis: Jenis;
  awal: string;
  bawaan: string;
  diedit: boolean;
  contoh: KonteksRender | null;
}) {
  const [teks, setTeks] = useState(awal);
  const [pesan, setPesan] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const kotak = useRef<HTMLTextAreaElement>(null);
  const { galat } = validasiTemplate(jenis, teks);
  const boleh = PENANDA.filter((p) => p.jenis.includes(jenis));

  function sisipkan(nama: string) {
    const el = kotak.current;
    if (!el || !nama) return;
    const sisip = `{${nama}}`;
    const [a, b] = [el.selectionStart, el.selectionEnd];
    setTeks(teks.slice(0, a) + sisip + teks.slice(b));
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(a + sisip.length, a + sisip.length);
    });
  }

  const simpan = (konfirmasi = false): void =>
    start(async () => {
      const r = await simpanTemplate(jenis, teks, konfirmasi);
      if (r.ok) return setPesan("Template tersimpan. Semua jarkoman jenis ini memakai teks baru.");
      if ("hilang" in r) {
        const daftar = r.hilang.map((n) => `{${n}}`).join(", ");
        if (confirm(`Variabel ini dihapus dari template: ${daftar}. Teks tetap disimpan?`)) return simpan(true);
        return setPesan(null);
      }
      setPesan(r.pesan);
    });

  const kembalikan = () => {
    if (!confirm("Kembalikan ke teks asli? Perubahan pada template ini akan hilang.")) return;
    start(async () => {
      const r = await kembalikanTemplate(jenis);
      if (r.ok) {
        setTeks(bawaan);
        setPesan("Template dikembalikan ke teks asli.");
      } else setPesan(r.pesan);
    });
  };

  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <Kartu className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg">Teks template</h2>
          <label className="text-xs font-semibold text-ink-muted">
            <span className="sr-only">Sisipkan variabel</span>
            <select value="" onChange={(e) => sisipkan(e.target.value)}
              className="rounded-xl border border-garis bg-kartu px-3 py-2 text-sm font-normal text-ink focus-visible:outline-2 focus-visible:outline-cta">
              <option value="">+ Sisipkan variabel…</option>
              {boleh.map((p) => (
                <option key={p.nama} value={p.nama}>{p.label} — {`{${p.nama}}`}</option>
              ))}
            </select>
          </label>
        </div>
        <p className="text-xs text-ink-muted">
          Ubah kalimatnya sesuka hati. Bagian <code>{"{seperti_ini}"}</code> adalah variabel: isinya otomatis dari data kelas, jangan diubah ejaannya.
        </p>
        <textarea ref={kotak} value={teks} onChange={(e) => setTeks(e.target.value)} rows={20} aria-label="Teks template"
          aria-invalid={galat.length > 0}
          className="w-full rounded-xl border border-garis p-3 text-sm leading-relaxed focus-visible:outline-2 focus-visible:outline-cta" />
        {galat.length > 0 && (
          <ul role="alert" className="list-disc space-y-0.5 pl-5 text-xs text-oranye">
            {galat.map((g) => <li key={g}>{g}</li>)}
          </ul>
        )}
        <div className="flex flex-wrap gap-2">
          <button disabled={pending || galat.length > 0 || teks === awal} aria-busy={pending} onClick={() => simpan()}
            className="rounded-[16px] bg-cta px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
            {pending ? "Menyimpan…" : "Simpan"}
          </button>
          {(diedit || teks !== bawaan) && (
            <button disabled={pending} onClick={kembalikan}
              className="rounded-[16px] border border-ink/30 bg-kartu px-4 py-2.5 text-sm font-semibold hover:bg-latar disabled:opacity-60">
              Kembalikan ke teks asli
            </button>
          )}
        </div>
        {pesan && <p role="status" className="text-sm text-ink-muted">{pesan}</p>}
      </Kartu>

      <Kartu className="space-y-3 lg:sticky lg:top-6">
        <h2 className="text-lg">Pratinjau</h2>
        {contoh ? (
          <>
            <p className="text-xs text-ink-muted">Contoh dengan data {contoh.kelas.nama}{contoh.sesi ? `, sesi ${contoh.sesi.nomor}` : ""}.</p>
            <PratinjauWA bagian={renderJarkoman(jenis, contoh, teks).bagian} gambar={jenis === "h7" || jenis === "h1"} />
          </>
        ) : (
          <p className="text-sm text-ink-muted">Belum ada data kelas untuk pratinjau.</p>
        )}
      </Kartu>
    </div>
  );
}
