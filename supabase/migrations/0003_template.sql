-- Template jarkoman yang diedit admin. Tidak ada baris = pakai teks bawaan di kode (lib/jarkoman/penanda.ts).
create table template (
  jenis jenis_jarkoman primary key,
  isi text not null check (length(trim(isi)) > 0),
  oleh text,
  diperbarui_at timestamptz not null default now()
);
alter table template enable row level security;
create policy "login penuh" on template for all to authenticated using (true) with check (true);
