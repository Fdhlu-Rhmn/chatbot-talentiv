import { afterEach, expect, test, vi } from "vitest";
import { ambilDataSumber } from "@/lib/sumber";
import { petakanOrder } from "@/lib/sumber/supabase";

afterEach(() => {
  delete process.env.SUMBER_DATA;
  delete process.env.SUMBER_URL;
  delete process.env.SUMBER_KEY;
  vi.unstubAllGlobals();
});

// Bentuk respons GET /orders/{order_id} (disingkat, tanpa data customer).
const detail = (packageId: string) => ({
  class: { package_id: packageId, package_name: "Data Analyst Fast Track", program_name: "Data Analyst Fast Track", cohort_name: "Batch Desember 2026" },
  customer: { name: "X", email: "x@x", phone: "0" },
  access: {
    tna_url: "https://app.talentiv.id/kelas/tlv-da-2612/tna",
    guide_url: "https://app.talentiv.id/panduan",
    calendar: { ics_url: "https://ics", google_url: "https://gcal" },
    sessions: [
      { session_id: "s2", zoom_url: "https://zoom/j/2", zoom_meeting_id: "83725826010", attendance_url: "https://hadir/2", slides: [] },
      { session_id: "s1", zoom_url: "https://zoom/j/1", zoom_meeting_id: null, attendance_url: null, slides: [{ url: "https://deck/1", title: "M1" }] },
    ],
  },
  sessions: [
    { session_id: "s1", number: 1, title: "Onboarding", starts_at: "2026-12-08T12:30:00+00:00", mentor_name: "Ardan" },
    { session_id: "s2", number: 2, title: "SQL", starts_at: "2026-12-09T12:30:00+00:00", mentor_name: null },
  ],
});

test("petakanOrder: kelas & sesi dari detail order", () => {
  const { kelas, sesi } = petakanOrder(detail("tlv-da-2612-plus"));
  expect(kelas).toEqual({
    sourceId: "tlv-da-2612-plus",
    nama: "Data Analyst Fast Track Batch Desember 2026",
    program: "Data Analyst Fast Track",
    namaCourse: "Data Analyst Fast Track Batch Desember 2026",
    jenisKelas: "plus",
    linkTna: "https://app.talentiv.id/kelas/tlv-da-2612/tna",
    linkGcal: "https://gcal",
    linkIcal: "https://ics",
    linkDeck: "https://deck/1",
    linkStudentGuide: "https://app.talentiv.id/panduan",
  });
  expect(petakanOrder(detail("tlv-da-2612-fast-track")).kelas.jenisKelas).toBe("essentials");
  const bnsp = detail("tlv-hrspv-2612-sertifikat");
  bnsp.class.program_name = "Sertifikasi HR Supervisor BNSP";
  expect(petakanOrder(bnsp).kelas.jenisKelas).toBe("bnsp");
  expect(sesi[1]).toMatchObject({
    sourceId: "tlv-da-2612-plus:s2", kelasSourceId: "tlv-da-2612-plus", nomor: 2, topik: "SQL",
    zoomLink: "https://zoom/j/2", meetingId: "837 2582 6010", passcode: null,
    mentorNama: null, mentorProfil: [], linkPresensi: "https://hadir/2",
  });
  expect(sesi[1].mulai.toISOString()).toBe("2026-12-09T12:30:00.000Z");
  expect(sesi[0].meetingId).toBeNull();
  expect(JSON.stringify({ kelas, sesi })).not.toContain("x@x");
});

test("supabase: hanya order paid, satu detail per package, lewati test, ikuti cursor", async () => {
  process.env.SUMBER_DATA = "supabase";
  process.env.SUMBER_URL = "https://api.test/v1/";
  process.env.SUMBER_KEY = "k";
  const dipanggil: string[] = [];
  vi.stubGlobal("fetch", vi.fn(async (url: string, init: RequestInit) => {
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer k");
    const path = url.replace("https://api.test/v1", "");
    dipanggil.push(path);
    const body =
      path === "/orders?status=paid"
        ? { data: [{ order_id: "A1", class: { package_id: "p1", is_test: false } }, { order_id: "T1", class: { package_id: "pt", is_test: true } }], has_more: true, next_cursor: "c2" }
        : path === "/orders?status=paid&cursor=c2"
          ? { data: [{ order_id: "A2", class: { package_id: "p1", is_test: false } }, { order_id: "B1", class: { package_id: "p2", is_test: false } }], has_more: false, next_cursor: null }
          : detail(path === "/orders/A1" ? "p1" : "p2");
    return new Response(JSON.stringify(body));
  }));
  const { kelas, sesi } = await ambilDataSumber();
  expect(kelas.map((k) => k.sourceId)).toEqual(["p1", "p2"]);
  expect(sesi).toHaveLength(4);
  // p1 & p2 memakai session_id yang sama (s1, s2): source_id sesi tetap unik untuk upsert.
  expect(new Set(sesi.map((s) => s.sourceId)).size).toBe(4);
  expect(dipanggil.filter((p) => /^\/orders\/\w+$/.test(p)).sort()).toEqual(["/orders/A1", "/orders/B1"]);
});

test("supabase: HTTP gagal melempar error", async () => {
  process.env.SUMBER_DATA = "supabase";
  process.env.SUMBER_URL = "https://api.test/v1";
  process.env.SUMBER_KEY = "k";
  vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 401 })));
  await expect(ambilDataSumber()).rejects.toThrow("HTTP 401");
});

test("mock: 3 kelas, setiap sesi milik kelas yang ada", async () => {
  process.env.SUMBER_DATA = "mock";
  const { kelas, sesi } = await ambilDataSumber();
  expect(kelas).toHaveLength(3);
  const ids = new Set(kelas.map((k) => k.sourceId));
  expect(sesi.length).toBeGreaterThan(0);
  expect(sesi.every((s) => ids.has(s.kelasSourceId))).toBe(true);
  expect(sesi.some((s) => s.linkPresensi === null)).toBe(true);
});

test("SUMBER_DATA tidak dikenal", async () => {
  process.env.SUMBER_DATA = "lain";
  await expect(ambilDataSumber()).rejects.toThrow("SUMBER_DATA tidak dikenal: lain");
});
