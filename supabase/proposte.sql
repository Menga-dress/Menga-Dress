-- Menga Dress: manichini proposti dagli utenti all'amministratore.
-- Incolla tutto in Supabase → SQL Editor → New query → Run (basta una volta, dopo setup.sql).
-- Chi ha un account manda un suo manichino; lo vede solo l'amministratore, che lo accetta
-- (e allora diventa un manichino per tutti) o lo rifiuta. Tutto nel piano gratuito.

-- 1) Le proposte: una riga per manichino inviato.
create table if not exists public.proposte_manichini (
  id       text        primary key,
  user_id  uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  data     jsonb       not null default '{}'::jsonb,
  stato    text        not null default 'in_attesa' check (stato in ('in_attesa', 'accettato', 'rifiutato')),
  created  timestamptz not null default now(),
  modified timestamptz not null default now()
);
alter table public.proposte_manichini enable row level security;

-- Chi propone: può solo inviare a suo nome (in attesa), vedere e ritirare le sue.
drop policy if exists "proposte: invio le mie" on public.proposte_manichini;
create policy "proposte: invio le mie" on public.proposte_manichini
  for insert to authenticated
  with check (user_id = auth.uid() and stato = 'in_attesa');
drop policy if exists "proposte: vedo le mie o tutte se admin" on public.proposte_manichini;
create policy "proposte: vedo le mie o tutte se admin" on public.proposte_manichini
  for select to authenticated
  using (user_id = auth.uid() or exists (select 1 from public.admins a where a.user_id = auth.uid()));
drop policy if exists "proposte: decide l'amministratore" on public.proposte_manichini;
create policy "proposte: decide l'amministratore" on public.proposte_manichini
  for update to authenticated
  using (exists (select 1 from public.admins a where a.user_id = auth.uid()))
  with check (exists (select 1 from public.admins a where a.user_id = auth.uid()));
drop policy if exists "proposte: tolgo le mie o admin" on public.proposte_manichini;
create policy "proposte: tolgo le mie o admin" on public.proposte_manichini
  for delete to authenticated
  using (user_id = auth.uid() or exists (select 1 from public.admins a where a.user_id = auth.uid()));

-- 2) Le immagini delle proposte: cartella privata <id utente>/<id manichino>-base.jpg e -zone.png.
--    Le vede chi le ha mandate e l'amministratore.
insert into storage.buckets (id, name, public)
values ('proposte', 'proposte', false)
on conflict (id) do nothing;
drop policy if exists "proposte file: le mie" on storage.objects;
create policy "proposte file: le mie" on storage.objects
  for all to authenticated
  using (bucket_id = 'proposte' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'proposte' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "proposte file: l'amministratore" on storage.objects;
create policy "proposte file: l'amministratore" on storage.objects
  for all to authenticated
  using (bucket_id = 'proposte' and exists (select 1 from public.admins a where a.user_id = auth.uid()))
  with check (bucket_id = 'proposte' and exists (select 1 from public.admins a where a.user_id = auth.uid()));
