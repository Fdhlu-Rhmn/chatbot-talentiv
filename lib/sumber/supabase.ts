import type { DataSumber, KelasSumber, SesiSumber } from "./index";

// API app.talentiv.id (Edge Function): GET /orders?status=paid, GET /orders/{order_id}.
// Data customer tidak dipetakan dan tidak disimpan.
interface OrderRingkas {
  order_id: string;
  class: { package_id: string; is_test: boolean };
}

interface OrderDetail {
  class: { package_id: string; package_name: string; program_name: string; cohort_name: string };
  access?: {
    tna_url?: string | null;
    guide_url?: string | null;
    calendar?: { ics_url?: string | null; google_url?: string | null };
    sessions?: {
      session_id: string;
      zoom_url?: string | null;
      zoom_meeting_id?: string | null;
      attendance_url?: string | null;
      slides?: { url: string }[];
    }[];
  };
  sessions: { session_id: string; number: number; title?: string | null; starts_at: string; mentor_name?: string | null }[];
}

// 83725826010 -> "837 2582 6010", sama dengan format yang dibagikan Zoom.
function formatMeetingId(id: string | null | undefined): string | null {
  if (!id) return null;
  const d = id.replace(/\D/g, "");
  return d.length >= 10 ? `${d.slice(0, 3)} ${d.slice(3, -4)} ${d.slice(-4)}` : d;
}

export function petakanOrder(o: OrderDetail): { kelas: KelasSumber; sesi: SesiSumber[] } {
  const c = o.class;
  const akses = new Map((o.access?.sessions ?? []).map((s) => [s.session_id, s]));
  const nama = `${c.package_name} ${c.cohort_name}`;
  const kelas: KelasSumber = {
    sourceId: c.package_id,
    nama,
    program: c.program_name,
    namaCourse: nama,
    jenisKelas: /bnsp/i.test(`${c.program_name} ${c.package_name}`) ? "bnsp" : c.package_id.endsWith("-plus") ? "plus" : "essentials",
    linkTna: o.access?.tna_url ?? null,
    linkGcal: o.access?.calendar?.google_url ?? null,
    linkIcal: o.access?.calendar?.ics_url ?? null,
    linkDeck: o.access?.sessions?.find((s) => s.slides?.length)?.slides?.[0].url ?? null,
    linkStudentGuide: o.access?.guide_url ?? null,
  };
  const sesi = o.sessions.map((s): SesiSumber => {
    const a = akses.get(s.session_id);
    return {
      // Package biasa & Plus satu cohort berbagi session_id; tiap package punya baris sesi sendiri.
      sourceId: `${c.package_id}:${s.session_id}`,
      kelasSourceId: c.package_id,
      nomor: s.number,
      topik: s.title ?? null,
      mulai: new Date(s.starts_at),
      zoomLink: a?.zoom_url ?? null,
      meetingId: formatMeetingId(a?.zoom_meeting_id),
      passcode: null, // pwd di link Zoom terenkripsi, bukan passcode asli
      mentorNama: s.mentor_name ?? null,
      mentorProfil: [], // tidak tersedia di API
      linkPresensi: a?.attendance_url ?? null,
    };
  });
  return { kelas, sesi };
}

async function ambil<T>(path: string): Promise<T> {
  const url = process.env.SUMBER_URL;
  const key = process.env.SUMBER_KEY;
  if (!url || !key) throw new Error("SUMBER_URL / SUMBER_KEY belum diisi");
  const res = await fetch(`${url.replace(/\/$/, "")}${path}`, {
    headers: { Authorization: `Bearer ${key}` },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`API Talentiv ${path.split("?")[0]} gagal: HTTP ${res.status}`);
  return res.json() as Promise<T>;
}

export async function dataSupabase(): Promise<DataSumber> {
  // Satu order paid per package cukup: jadwal & link sama untuk semua peserta package itu.
  const wakil = new Map<string, string>();
  let cursor: string | null = null;
  do {
    const q: string = cursor ? `&cursor=${encodeURIComponent(cursor)}` : "";
    const hal: { data: OrderRingkas[]; has_more: boolean; next_cursor: string | null } = await ambil(`/orders?status=paid${q}`);
    for (const o of hal.data) {
      if (!o.class.is_test && !wakil.has(o.class.package_id)) wakil.set(o.class.package_id, o.order_id);
    }
    cursor = hal.has_more ? hal.next_cursor : null;
  } while (cursor);

  const hasil = await Promise.all([...wakil.values()].map((id) => ambil<OrderDetail>(`/orders/${encodeURIComponent(id)}`)));
  const kelas: KelasSumber[] = [];
  const sesi: SesiSumber[] = [];
  for (const o of hasil) {
    const p = petakanOrder(o);
    kelas.push(p.kelas);
    sesi.push(...p.sesi);
  }
  return { kelas, sesi };
}
