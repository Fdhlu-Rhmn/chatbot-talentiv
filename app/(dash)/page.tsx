import Link from "next/link";
import { AksiHeader, TombolSinkron } from "@/components/AksiHeader";
import { Filter } from "@/components/Filter";
import { JamKirim } from "@/components/JamKirim";
import { KolomVariabel } from "@/components/KolomVariabel";
import { PratinjauWA } from "@/components/PratinjauWA";
import { BadgeStatus, JudulHalaman, Kartu, tanpaSeason } from "@/components/ui";
import { modeDemo, muatDashboard } from "@/lib/data";
import { siapkanDashboard, type ParamDashboard } from "@/lib/jarkoman/dashboard";
import { kirimEfektif } from "@/lib/jarkoman/rencana";
import { LABEL_JENIS, teksTemplate } from "@/lib/jarkoman/susun";
import type { Jenis } from "@/lib/jarkoman/types";
import { daftarVariabel, jumlahVariabel } from "@/lib/jarkoman/variabel";
import { keInputWib, tanggalPendek } from "@/lib/jarkoman/waktu";

export const dynamic = "force-dynamic";

const ketTemplate = (jenis: Jenis, teks: string) =>
  `${jenis === "h7" || jenis === "h1" ? "Gambar + teks" : "Teks"} · ${jumlahVariabel(teks)} variabel`;
const WAKTU_KIRIM: Record<Jenis, string> = {
  h7: "Dikirim ke grup WhatsApp kelas · H-7 dari sesi perdana",
  h1: "Dikirim ke grup WhatsApp kelas · H-1 dari sesi perdana",
  pengingat: "Dikirim ke grup WhatsApp kelas · sebelum sesi dimulai",
  presensi: "Dikirim ke grup WhatsApp kelas · setelah sesi selesai",
};

const urlDengan = (p: ParamDashboard, ubah: ParamDashboard, hash = "") => {
  const q = new URLSearchParams(Object.entries({ ...p, ...ubah }).filter(([, v]) => v) as [string, string][]);
  return `/?${q.toString()}${hash}`;
};

const PER_HALAMAN = 10;

export default async function Dashboard({ searchParams }: { searchParams: Promise<ParamDashboard> }) {
  const p = await searchParams;
  const data = await muatDashboard();
  const now = new Date();
  const d = siapkanDashboard(data, p, now);
  const t = d.terpilih;
  const demo = modeDemo();
  const waTerhubung = Boolean(process.env.WA_PHONE_NUMBER_ID && process.env.WA_TOKEN);
  const aktif = d.kelasTerpilih.filter((k) => k.otomasiAktif).length;
  const semuaAktif = d.kelasTerpilih.length > 0 && aktif === d.kelasTerpilih.length;
  const jumlahHal = Math.max(1, Math.ceil(d.baris.length / PER_HALAMAN));
  const hal = Math.min(Math.max(1, Number(p.hal) || 1), jumlahHal);
  const barisHal = d.baris.slice((hal - 1) * PER_HALAMAN, hal * PER_HALAMAN);
  const filterTabel = d.filter.filter((f) => f.nama === "program" || f.nama === "jenis");

  return (
    <div className="mx-auto max-w-[1400px] space-y-5">
      {demo && (
        <p role="status" className="rounded-xl border border-oranye/30 bg-[#FDE8D7] px-4 py-2 text-sm text-[#8A3B08]">
          Mode demo: data contoh dari brief, belum tersambung ke database. Perubahan tidak disimpan.
        </p>
      )}

      <JudulHalaman atas="Talentiv Academy · Otomasi Jarkoman" judul="Dashboard Jarkoman"
        aksi={<AksiHeader kelasIds={d.kelasTerpilih.map((k) => k.id)} semuaAktif={semuaAktif} />} />

      <Kartu className="grid gap-px overflow-hidden !bg-garis !p-0 grid-cols-2 xl:grid-cols-4 [&>div]:space-y-0.5 [&>div]:bg-kartu [&>div]:px-4 [&>div]:py-3 sm:[&>div]:px-5 sm:[&>div]:py-4">
        <div>
          <p className="text-xs text-ink-muted">Nomor WhatsApp</p>
          <p className="font-semibold">{process.env.WA_BUSINESS_NUMBER || "Belum diatur"}</p>
          <p className={`text-xs ${waTerhubung ? "text-cta" : "text-ink-muted"}`}>
            {waTerhubung ? "Terhubung ke API resmi Meta" : "Belum terhubung ke API Meta"}
          </p>
        </div>
        <div>
          <p className="text-xs text-ink-muted">Season aktif</p>
          <p className="font-semibold">{d.seasonAktif || "Belum ada kelas"}</p>
          <p className="text-xs text-ink-muted">Program dikelompokkan per season</p>
        </div>
        <div>
          <p className="text-xs text-ink-muted">Status otomasi</p>
          <p className="font-semibold">{aktif === 0 ? "Belum dimulai" : `Aktif · ${aktif} dari ${d.kelasTerpilih.length} kelas`}</p>
          <p className="text-xs text-ink-muted">Notifikasi ke admin di setiap jam kirim</p>
        </div>
        <div>
          <p className="text-xs text-ink-muted">Sinkron data app.talentiv.id</p>
          <p className="font-semibold">
            {data.pengaturan.sinkron_terakhir ? tanggalPendek(new Date(data.pengaturan.sinkron_terakhir)) : "Belum pernah"}
          </p>
          {demo ? <p className="text-xs text-ink-muted">Otomatis setiap 5 menit</p> : <TombolSinkron />}
        </div>
      </Kartu>

      <Kartu><Filter filter={d.filter} /></Kartu>

      {t ? (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.1fr)_minmax(0,1.1fr)]">
          <Kartu className="lg:sticky lg:top-6">
            <h2 className="mb-3 text-lg">Template</h2>
            <div className="space-y-1">
              {(Object.keys(LABEL_JENIS) as Jenis[]).map((jenis) => {
                const pilih = t.j.jenis === jenis;
                return (
                  <Link key={jenis} href={urlDengan(p, { jenis, j: undefined })} aria-current={pilih ? "true" : undefined}
                    className={`block rounded-xl border px-3 py-2.5 ${pilih ? "border-cta/40 bg-[#DDF3EF]" : "border-transparent hover:bg-latar"}`}>
                    <p className="text-sm font-semibold">{LABEL_JENIS[jenis]}</p>
                    <p className="text-xs text-ink-muted">{ketTemplate(jenis, teksTemplate(data, jenis))}</p>
                  </Link>
                );
              })}
            </div>
          </Kartu>

          <Kartu className="lg:sticky lg:top-6">
            <KolomVariabel
              judul={`Variabel · ${LABEL_JENIS[t.j.jenis]}`}
              variabel={daftarVariabel(t.j.jenis, t.t, d.perdana.get(t.j.kelasId)!.mulai, teksTemplate(data, t.j.jenis))}
            />
          </Kartu>

          <Kartu>
            <div className="mb-3 flex items-baseline justify-between gap-2">
              <h2 className="text-lg">Jarkoman</h2>
              <span className="text-xs text-ink-muted">Pratinjau WhatsApp</span>
            </div>
            <p className="mb-3 text-sm">
              <span className="font-semibold">{t.t.kelas.nama}</span>
              {t.t.sesi && <> · Sesi {t.t.sesi.nomor}</>}
              <br />
              <span className="text-ink-muted">Jadwal kirim {tanggalPendek(t.t.kirimAt)}</span>
            </p>
            {t.t.hasil.kosong.length > 0 && (
              <p role="alert" className="mb-3 rounded-xl bg-[#FDE8D7] px-3 py-2 text-sm text-[#8A3B08]">
                Belum lengkap: {t.t.hasil.kosong.join(", ")}. Lengkapi di kolom Variabel.
              </p>
            )}
            <PratinjauWA bagian={t.t.hasil.bagian} gambar={t.j.jenis === "h7" || t.j.jenis === "h1"} />
            <p className="mt-2 text-xs text-ink-muted">{WAKTU_KIRIM[t.j.jenis]}</p>
          </Kartu>
        </div>
      ) : (
        <Kartu>
          <p className="font-semibold">Belum ada jarkoman untuk filter ini.</p>
          <p className="text-sm text-ink-muted">Ubah filter di atas, atau jalankan sinkron untuk mengambil kelas dari app.talentiv.id.</p>
        </Kartu>
      )}

      <Kartu>
        <div id="jadwal" className="mb-3 flex scroll-mt-20 flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg">Jadwal jarkoman · Season {d.seasonAktif}</h2>
          <span className="text-xs text-ink-muted">Jam dalam WIB · ubah jam untuk menggeser satu jarkoman</span>
        </div>
        <div className="mb-4"><Filter filter={filterTabel} ringkas /></div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="text-xs text-ink-muted">
              <tr className="border-b border-garis">
                <th className="py-2.5 pr-4 font-semibold">Program & batch</th>
                <th className="py-2.5 pr-4 font-semibold">Sesi</th>
                <th className="py-2.5 pr-4 font-semibold">Template</th>
                <th className="py-2.5 pr-4 font-semibold">Jadwal kirim</th>
                <th className="py-2.5 pr-4 font-semibold">Variabel</th>
                <th className="py-2.5 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {barisHal.map((b) => {
                const total = jumlahVariabel(teksTemplate(data, b.j.jenis));
                const kosong = b.t.hasil.kosong;
                const pilih = t?.j.id === b.j.id;
                return (
                  <tr key={b.j.id} className={`border-b border-garis/70 last:border-0 ${pilih ? "bg-[#DDF3EF]/60" : "hover:bg-latar/60"}`}>
                    <td className="py-3 pr-4">
                      <Link href={urlDengan(p, { j: b.j.id, hal: String(hal) })} title={b.t.kelas.nama} className="font-medium hover:text-cta hover:underline">{tanpaSeason(b.t.kelas.nama, d.seasonAktif)}</Link>
                    </td>
                    <td className="py-3 pr-4">{b.t.sesi ? `Sesi ${b.t.sesi.nomor}${b.t.sesi.topik ? ` · ${b.t.sesi.topik}` : ""}` : "Sesi perdana"}</td>
                    <td className="py-3 pr-4">{LABEL_JENIS[b.j.jenis]}</td>
                    <td className="py-3 pr-4">
                      <JamKirim key={kirimEfektif(b.j).getTime()} id={b.j.id} nilai={keInputWib(kirimEfektif(b.j))}
                        manual={Boolean(b.j.kirimAtManual)} terkunci={demo || b.j.status === "sudah_dikirim"} />
                    </td>
                    <td className="py-3 pr-4">
                      {kosong.length ? <span className="text-oranye">{kosong.join(", ")} kosong</span> : `${total}/${total} lengkap`}
                    </td>
                    <td className="py-3">
                      <BadgeStatus label={b.status} />
                      {b.j.error && <p className="mt-0.5 max-w-48 text-[11px] text-[#8F1D1D]">{b.j.error}</p>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {d.baris.length === 0 && <p className="py-4 text-sm text-ink-muted">Tidak ada jadwal untuk filter ini.</p>}
        </div>
        {jumlahHal > 1 && (
          <nav aria-label="Halaman jadwal" className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
            <p className="text-ink-muted">
              {(hal - 1) * PER_HALAMAN + 1}–{Math.min(hal * PER_HALAMAN, d.baris.length)} dari {d.baris.length} jadwal
            </p>
            <div className="flex flex-wrap gap-1">
              {hal > 1 && (
                <Link href={urlDengan(p, { hal: String(hal - 1) }, "#jadwal")} className="rounded-xl border border-garis px-3 py-1.5 hover:bg-latar">‹ Sebelumnya</Link>
              )}
              {Array.from({ length: jumlahHal }, (_, i) => i + 1).map((n) => (
                <Link key={n} href={urlDengan(p, { hal: String(n) }, "#jadwal")} aria-current={n === hal ? "page" : undefined}
                  className={`min-w-9 rounded-xl px-3 py-1.5 text-center ${n === hal ? "bg-samping font-semibold text-white" : "border border-garis hover:bg-latar"}`}>
                  {n}
                </Link>
              ))}
              {hal < jumlahHal && (
                <Link href={urlDengan(p, { hal: String(hal + 1) }, "#jadwal")} className="rounded-xl border border-garis px-3 py-1.5 hover:bg-latar">Berikutnya ›</Link>
              )}
            </div>
          </nav>
        )}
      </Kartu>
    </div>
  );
}
