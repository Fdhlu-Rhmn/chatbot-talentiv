// Tampil selama halaman dashboard memuat data dari server.
export default function Memuat() {
  return (
    <div role="status" className="space-y-4">
      <p aria-busy="true" className="text-sm text-ink-muted">Memuat data…</p>
      <div className="h-8 w-64 animate-pulse rounded-xl bg-garis/70" />
      <div className="h-32 animate-pulse rounded-2xl bg-garis/50" />
      <div className="h-64 animate-pulse rounded-2xl bg-garis/50" />
    </div>
  );
}
