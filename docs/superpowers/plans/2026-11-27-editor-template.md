# Editor Template Jarkoman Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Admin can edit the wording of the 4 jarkoman templates from the dashboard, while `{...}` variables stay locked to app data / computed values.

**Architecture:** A fixed token registry (`lib/jarkoman/penanda.ts`) maps each `{token}` to a value from the render context. `renderJarkoman` stops using hardcoded builder functions and instead parses a template string (stored in table `template`, falling back to built-in default text). A new `/template` page edits the string with insert-token buttons, a live preview, and server-side validation.

**Tech Stack:** Next.js 15 App Router (server actions), Supabase (Postgres + RLS), Vitest, PGlite for migration tests.

**Spec:** `docs/superpowers/specs/2026-11-27-editor-template-design.md`

## Global Constraints

- One template per jenis (`h7`, `h1`, `pengingat`, `presensi`) for all classes. No per-program templates, no version history.
- Default text must render **byte-identical** output to today: existing fixtures `tests/fixtures/{h7,pengingat,presensi}.txt` keep passing unchanged.
- Validation runs on the server (server action), not only in the browser.
- Unknown token, or a token not allowed for that jenis → reject; error message names the token.
- A token present in default text but missing in the new text → warn; save only after confirmation.
- Empty text → reject.
- Demo mode (`modeDemo()`) → save returns the existing `DEMO` result.
- UI copy in Indonesian. No new dependencies.
- Do NOT commit. User reviews every commit first and commits must have no `Co-Authored-By` line. Each task ends with "show diff", not "commit".

## Review Focus

1. Token typed in wrong case or with spaces (`{Nama_Kelas}`, `{ nama_kelas }`): rejected as unknown, not silently printed to participants. → Task 1 test.
2. Text with stray braces that aren't tokens (`{}` or `{123}` or emoji next to braces): only `{[a-z_]+}` is treated as a token; others stay literal text. → Task 1 test.
3. Admin removes `{link_zoom}` from Pengingat: jarkoman no longer reports Link Zoom as missing, and the variable panel no longer lists it. → Task 2 + Task 3 tests.
4. Saved template uses `{link_zoom}` in H-7 via direct DB edit (bypassing UI): render treats it as empty and does not crash. → Task 2 test.
5. `{profil_mentor}` with empty profile list: its whole line disappears, no blank line left behind. → Task 2 test.

---

### Task 1: Token registry, default texts, parser and validator

**Files:**
- Create: `lib/jarkoman/penanda.ts`
- Test: `tests/penanda.test.ts`

**Interfaces:**
- Consumes: `Jenis` from `lib/jarkoman/types.ts`; `Kategori`, `KonteksRender` from `lib/jarkoman/template.ts`; time helpers from `lib/jarkoman/waktu.ts`.
- Produces:
  - `interface Penanda { nama: string; label: string; kategori: Kategori; jenis: Jenis[]; field?: string; nilai: (ctx: KonteksRender) => string | null; baris?: (ctx: KonteksRender) => string[] }` (`baris` only for `profil_mentor`).
  - `PENANDA: Penanda[]`, `cariPenanda(nama: string): Penanda | undefined`
  - `TEMPLATE_BAWAAN: Record<Jenis, string>` (h1 === h7 text).
  - `RE_PENANDA = /\{([a-z_]+)\}/g`
  - `penandaDipakai(teks: string): string[]` (unique names in order)
  - `validasiTemplate(jenis: Jenis, teks: string): { galat: string[]; hilang: string[] }`

Token list (name → value; `field` = key used for `kosong` label via `LABEL_FIELD`):

| nama | jenis | nilai | field |
|---|---|---|---|
| `nama_kelas` | all | `kelas.nama` | `nama` |
| `nama_course` | all | `kelas.namaCourse` | `namaCourse` |
| `link_tna`, `link_gcal`, `link_ical`, `link_deck`, `link_student_guide` | all | kelas link | `linkTna` … |
| `tanggal_sesi_perdana` | h7, h1 | `tanggalPanjang(perdana.mulai)` | — |
| `sapaan` | all | `sapaan(kirimAt)` ("Sore") | — |
| `sapaan_kecil` | all | lowercase of above ("sore") | — |
| `nomor_sesi` | pengingat, presensi | `String(sesi.nomor)` | — |
| `topik` | pengingat, presensi | `sesi.topik` | `topik` |
| `tanggal_sesi` | pengingat, presensi | `tanggalPendek(sesi.mulai)` | — |
| `keterangan_hari` | pengingat, presensi | `keteranganHari(kirimAt, sesi.mulai)` | — |
| `link_zoom`, `meeting_id`, `passcode` | pengingat, presensi | sesi field | `zoomLink`, `meetingId`, `passcode` |
| `nama_pembicara` | pengingat, presensi | `sesi.mentorNama` | `mentorNama` |
| `profil_mentor` | pengingat, presensi | `baris`: `sesi.mentorProfil.map(b => "* " + b)` | — (never "kosong") |
| `link_presensi` | presensi | `sesi.linkPresensi` | `linkPresensi` |
| `jam_tutup_presensi` | presensi | `jamTutupPresensi(kirimAt)` | — |

Kategori follows today's builder calls in `template.ts` (e.g. links → `link`, sapaan/tanggal → `waktu`, topik/nomor/pembicara → `sesi`, nama kelas/course → `kelas`).

`TEMPLATE_BAWAAN` = today's builder text rewritten with tokens, e.g. pengingat starts `"Selamat {sapaan}✨\n\nTania ingin mengingatkan rekan-rekan, bahwa kelas {topik} akan dilaksanakan {keterangan_hari} {tanggal_sesi} - selesai melalui Zoom Meeting. Berikut adalah link Zoom untuk kelas sesi {nomor_sesi} kita:\n{link_zoom}…"`, speaker line `"👤 Pembicara: *{nama_pembicara}*\n{profil_mentor}\n\nJangan lupa…"`; presensi starts `"Selamat {sapaan_kecil}, rekan-rekan!\n\n…kelas {nama_kelas} Sesi {nomor_sesi} 🙌…"`. Copy every literal from `lib/jarkoman/template.ts` exactly (emoji included).

- [ ] **Step 1: Write failing tests** in `tests/penanda.test.ts`:

```ts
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
```

- [ ] **Step 2: Run** `npx vitest run tests/penanda.test.ts` → FAIL (module not found).
- [ ] **Step 3: Implement** `lib/jarkoman/penanda.ts` per Interfaces. Error message format: `` `Variabel {${nama}} tidak dikenal` `` / `` `Variabel {${nama}} tidak bisa dipakai di ${jenis}` `` / `"Teks template tidak boleh kosong"`.
- [ ] **Step 4: Run** `npx vitest run tests/penanda.test.ts` → PASS.
- [ ] **Step 5: Show diff** to user (no commit).

### Task 2: Render from template text

**Files:**
- Modify: `lib/jarkoman/template.ts` (remove `h7`/`pengingat`/`presensi` builders; keep `Penyusun`, `LABEL_FIELD`, types)
- Test: `tests/template.test.ts` (add cases; existing cases unchanged)

**Interfaces:**
- Consumes: Task 1 `PENANDA`, `cariPenanda`, `TEMPLATE_BAWAAN`, `RE_PENANDA`.
- Produces: `renderJarkoman(jenis: Jenis, ctx: KonteksRender, teks: string = TEMPLATE_BAWAAN[jenis]): HasilRender` — same `HasilRender` shape as today.

Algorithm: split `teks` on `RE_PENANDA`; literal parts → `p.t()`; known token allowed for `jenis` → `p.v(nilai(ctx), kategori, field)`; token needing sesi while `ctx.sesi` is null, or not allowed for jenis → `p.v(null, kategori, field)` (shows "[… belum diisi]", never throws). Unknown token → literal text. `profil_mentor`: if `baris(ctx)` is empty, drop the token **and the newline right before it**; else emit lines joined with `"\n"`, each as `p.v(line, "sesi")`. Remove the `throw` for missing sesi.

- [ ] **Step 1: Add failing tests** in `tests/template.test.ts` (reuse `kelasBase`, `sesiBase`):

```ts
test("teks template kustom dipakai, variabel tetap dari data", () => {
  const r = renderJarkoman("presensi", { kelas: kelasBase, sesi: sesiBase, perdana: sesiBase, kirimAt: wib(2026, 11, 14, 11, 0) },
    "Halo {nama_kelas}, isi {link_presensi} sebelum {jam_tutup_presensi}");
  expect(r.teks).toBe(`Halo ${kelasBase.nama}, isi ${sesiBase.linkPresensi} sebelum 13.00`);
});
test("variabel yang dihapus dari template tidak dihitung kosong", () => {
  const sesi = { ...sesiBase, zoomLink: null };
  const ctx = { kelas: kelasBase, sesi, perdana: sesi, kirimAt: wib(2026, 11, 14, 7, 0) };
  expect(renderJarkoman("pengingat", ctx).kosong).toContain("Link Zoom");
  expect(renderJarkoman("pengingat", ctx, TEMPLATE_BAWAAN.pengingat.replace("{link_zoom}", "")).kosong).not.toContain("Link Zoom");
});
test("profil mentor kosong menghapus barisnya", () => {
  const sesi = { ...sesiBase, mentorProfil: [] };
  const r = renderJarkoman("pengingat", { kelas: kelasBase, sesi, perdana: sesi, kirimAt: wib(2026, 11, 14, 7, 0) });
  expect(r.teks).toContain("*Irfan Widyanto*\n\nJangan lupa");
});
test("penanda sesi di H-7 tidak membuat error", () => {
  const r = renderJarkoman("h7", { kelas: kelasBase, sesi: null, perdana: sesiBase, kirimAt: wib(2026, 11, 7, 10, 0) }, "Zoom: {link_zoom}");
  expect(r.teks).toBe("Zoom: [Link Zoom belum diisi]");
});
```

- [ ] **Step 2: Run** `npx vitest run tests/template.test.ts` → new tests FAIL.
- [ ] **Step 3: Implement** per Interfaces.
- [ ] **Step 4: Run** `npm test` → all PASS, including the 3 unchanged fixture tests (byte-identical default text).
- [ ] **Step 5: Show diff** (no commit).

### Task 3: Store templates and feed them into every render

**Files:**
- Create: `supabase/migrations/0003_template.sql`
- Modify: `lib/db.ts` (`muatSemua`, `muatUntukDispatch`), `lib/data.ts` (`dataDemo`), `lib/jarkoman/susun.ts`, `lib/jarkoman/variabel.ts`, `app/(dash)/page.tsx` (`KET_TEMPLATE`, `daftarVariabel` call)
- Test: `tests/skema.test.ts`, `tests/susun.test.ts`, `tests/variabel.test.ts`

**Interfaces:**
- Consumes: Task 2 `renderJarkoman(jenis, ctx, teks)`, Task 1 `TEMPLATE_BAWAAN`, `penandaDipakai`.
- Produces:
  - Table `template (jenis jenis_jarkoman primary key, isi text not null check (length(trim(isi)) > 0), oleh text, diperbarui_at timestamptz not null default now())`, RLS enabled + policy `"login penuh"` for `authenticated` (same as 0001).
  - `type TemplateTersimpan = Partial<Record<Jenis, string>>`; `DataJarkoman.template?: TemplateTersimpan`; `muatSemua` and `muatUntukDispatch` return `template` (rows → map); `dataDemo` returns `template: {}`.
  - `teksTemplate(d: { template?: TemplateTersimpan }, jenis: Jenis): string` in `susun.ts` (stored ?? `TEMPLATE_BAWAAN`); `susunJarkoman` passes it to `renderJarkoman`.
  - `daftarVariabel(jenis, t, perdana, teks: string = TEMPLATE_BAWAAN[jenis])` — each `DEF` entry gets `token: string`; entries whose token is not in `penandaDipakai(teks)` are dropped. `JUMLAH_VARIABEL` replaced by `jumlahVariabel(teks: string): number` (= `penandaDipakai(teks).length`).
  - Dashboard `KET_TEMPLATE` computed per request from `teksTemplate(data, jenis)`; h1 text no longer says "Sama dengan H-7".
- Add `0003_template.sql` to `dbBaru()` in `tests/skema.test.ts`.

- [ ] **Step 1: Write failing tests**:

```ts
// tests/skema.test.ts
test("template: satu baris per jenis, isi tidak boleh kosong", async () => {
  const db = await dbBaru();
  await db.query("insert into template (jenis, isi) values ('h7', 'Hai {nama_kelas}')");
  await expect(db.query("insert into template (jenis, isi) values ('h7', 'lagi')")).rejects.toThrow();
  await expect(db.query("insert into template (jenis, isi) values ('h1', '   ')")).rejects.toThrow();
});
// tests/susun.test.ts — reuse the file's existing fixture data `d` and a jarkoman row of jenis h7
test("template tersimpan dipakai saat menyusun", () => {
  const t = susunJarkoman({ ...d, template: { h7: "Hai {nama_kelas}" } }, jH7, now)!;
  expect(t.hasil.teks).toBe(`Hai ${t.kelas.nama}`);
});
// tests/variabel.test.ts
test("variabel yang tidak ada di template tidak ditampilkan", () => {
  const v = daftarVariabel("h7", t, wib(2026, 11, 14, 9, 0), "Hai {nama_kelas} {link_tna}");
  expect(v.map((x) => x.field)).toEqual(["nama", "linkTna"]);
});
```

- [ ] **Step 2: Run** `npm test` → new tests FAIL.
- [ ] **Step 3: Implement** per Interfaces.
- [ ] **Step 4: Run** `npm test` and `npx tsc --noEmit` → all PASS, no type errors.
- [ ] **Step 5: Show diff** (no commit). Tell user to run `0003_template.sql` in Supabase SQL Editor.

### Task 4: Template page, editor, and save actions

**Files:**
- Modify: `app/(dash)/actions.ts` (add actions), `components/NavSamping.tsx` (menu item)
- Create: `app/(dash)/template/page.tsx`, `components/EditorTemplate.tsx`
- Test: `tests/penanda.test.ts` already covers validation logic; this task is verified by typecheck + running the page.

**Interfaces:**
- Consumes: Task 1 `PENANDA`, `validasiTemplate`, `TEMPLATE_BAWAAN`; Task 2 `renderJarkoman`; Task 3 `teksTemplate`, `muatDashboard().template`; existing `jalankan`, `DEMO`, `HasilAksi`, `PratinjauWA`, `JudulHalaman`, `Kartu`, `LABEL_JENIS`.
- Produces:
  - `simpanTemplate(jenis: Jenis, isi: string, konfirmasiHilang: boolean): Promise<HasilAksi | { ok: false; hilang: string[] }>` — rejects bad `jenis`; runs `validasiTemplate`; `galat` → `{ ok: false, pesan: galat.join(". ") }`; `hilang.length && !konfirmasiHilang` → `{ ok: false, hilang }`; else upsert `{ jenis, isi, oleh: email, diperbarui_at }` on conflict `jenis`.
  - `kembalikanTemplate(jenis: Jenis): Promise<HasilAksi>` — deletes the row.
  - Page `/template?jenis=h7` (default `h7`): tabs per jenis (links), `<EditorTemplate>` with props `{ jenis, awal: string, bawaan: string, contoh: KonteksRender | null }`. `contoh` = context of the first jarkoman of that jenis from `siapkanDashboard`/`susunJarkoman` data (null if none → preview shows "Belum ada data kelas untuk pratinjau").
  - Menu item `{ href: "/template", label: "Template" }` after "Jadwal".
- Editor behavior: `<textarea>` (rows ~18, monospace off, keeps emoji); "Sisipkan variabel" `<select>` listing only tokens allowed for this jenis (label + `{nama}`) that inserts at cursor via `selectionStart/selectionEnd`; live `PratinjauWA` from `renderJarkoman(jenis, contoh, teks)`; inline client-side `validasiTemplate` errors shown as you type; Simpan → on `{ hilang }` response, `confirm("Variabel ini dihapus: … Teks tetap disimpan?")` then resend with `konfirmasiHilang: true`; "Kembalikan ke teks asli" with `confirm`. Buttons use `aria-busy={pending}` like existing ones.

- [ ] **Step 1: Implement actions** in `app/(dash)/actions.ts` per Interfaces.
- [ ] **Step 2: Implement** `components/EditorTemplate.tsx` and `app/(dash)/template/page.tsx` (`export const dynamic = "force-dynamic"`), add menu item.
- [ ] **Step 3: Run** `npx tsc --noEmit`, `npx next lint`, `npm test` → clean, all PASS.
- [ ] **Step 4: Manual check** on `http://localhost:3001/template` (after `0003_template.sql` is applied): edit H-7 wording → preview updates; type `{link_zom}` → error shown and save rejected; remove `{link_tna}` → confirm dialog; save → Dashboard pratinjau shows new wording; "Kembalikan ke teks asli" → original text returns.
- [ ] **Step 5: Show diff** (no commit).
