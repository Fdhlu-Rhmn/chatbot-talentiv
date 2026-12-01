"use client";
import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

// Spinner global: muncul saat link internal diklik, hilang saat URL sudah berganti.
// Menutup navigasi yang tidak memicu loading.tsx (ganti query: tab, baris tabel, pagination).
export function IndikatorPindah() {
  const path = usePathname();
  const sp = useSearchParams();
  const [aktif, setAktif] = useState(false);

  useEffect(() => setAktif(false), [path, sp]);

  useEffect(() => {
    // Next <Link> sudah memanggil preventDefault, jadi defaultPrevented tidak dicek.
    function klik(e: MouseEvent) {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      const u = new URL(a.href, location.href);
      if (u.origin !== location.origin) return;
      if (u.pathname === location.pathname && u.search === location.search) return; // hanya ganti #hash
      setAktif(true);
    }
    document.addEventListener("click", klik);
    return () => document.removeEventListener("click", klik);
  }, []);

  // Jaga-jaga kalau navigasi gagal: jangan biarkan spinner berputar selamanya.
  useEffect(() => {
    if (!aktif) return;
    const t = setTimeout(() => setAktif(false), 15000);
    return () => clearTimeout(t);
  }, [aktif]);

  if (!aktif) return null;
  return (
    <div role="status" className="pointer-events-none fixed inset-0 z-50 grid place-items-center">
      <span aria-busy="true" className="rounded-full border border-garis bg-kartu px-5 py-3 text-sm text-ink shadow-lg">Memuat…</span>
    </div>
  );
}
