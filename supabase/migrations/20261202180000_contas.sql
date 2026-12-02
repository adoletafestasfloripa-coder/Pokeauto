-- =====================================================================
--  POKÉ AUTO CHESS: contas com e-mail e senha
--  O progresso do treinador (perfil, Fichas, coleção, molduras,
--  conquistas, histórico...) fica guardado na conta, para entrar de
--  qualquer computador. Só o dono lê e grava o próprio progresso.
-- =====================================================================
create table if not exists public.perfis_salvos (
  id uuid primary key references auth.users (id) on delete cascade,
  dados jsonb not null default '{}'::jsonb,
  atualizado timestamptz not null default now()
);
alter table public.perfis_salvos enable row level security;

do $$ begin
  create policy salvo_ver on public.perfis_salvos for select to authenticated using (id = (select auth.uid()));
  create policy salvo_criar on public.perfis_salvos for insert to authenticated with check (id = (select auth.uid()));
  create policy salvo_editar on public.perfis_salvos for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
exception when duplicate_object then null;
end $$;
