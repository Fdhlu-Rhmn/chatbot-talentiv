// Tampil saat halaman di luar dashboard (/login, /k/[id]) sedang dimuat.
export default function Memuat() {
  return (
    <div role="status" className="grid min-h-dvh place-items-center">
      <p aria-busy="true" className="text-sm text-ink-muted">Memuat…</p>
    </div>
  );
}
