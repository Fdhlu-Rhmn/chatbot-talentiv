import type { Kelas, Sesi } from "@/lib/jarkoman/types";
import { dataMock } from "./mock";
import { dataSupabase } from "./supabase";

export type KelasSumber = Omit<Kelas, "id" | "otomasiAktif">;
export type SesiSumber = Omit<Sesi, "id" | "kelasId"> & { kelasSourceId: string };
export interface DataSumber {
  kelas: KelasSumber[];
  sesi: SesiSumber[];
}

// SUMBER_DATA=mock (contoh data) | supabase (API app.talentiv.id, lihat ./supabase.ts).
export async function ambilDataSumber(): Promise<DataSumber> {
  const mode = process.env.SUMBER_DATA ?? "mock";
  if (mode === "mock") return dataMock();
  if (mode === "supabase") return dataSupabase();
  throw new Error(`SUMBER_DATA tidak dikenal: ${mode}`);
}
