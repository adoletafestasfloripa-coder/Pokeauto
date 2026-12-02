-- =====================================================================
--  POKÉ AUTO CHESS: modo online
--  Login anônimo do Supabase (cada navegador vira um jogador), salas com
--  lobby, rodadas da partida (o time de cada jogador em cada rodada) e
--  clãs. Tudo com RLS: cada um só mexe no que é seu.
--  Pode rodar de novo sem quebrar (tudo é "if not exists").
-- =====================================================================

create table if not exists public.jogadores (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 24),
  avatar int not null default 25,
  moldura text not null default 'simples',
  titulo text not null default 'Treinador Novato',
  pdl int not null default 0,
  vitorias int not null default 0,
  atualizado timestamptz not null default now()
);

create table if not exists public.salas (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (char_length(nome) between 1 and 40),
  dono uuid not null references public.jogadores (id) on delete cascade,
  modo text not null default 'normal' check (modo in ('normal', 'ranqueada')),
  privada boolean not null default false,
  codigo text not null default upper(substr(md5(random()::text), 1, 5)),
  estado text not null default 'espera' check (estado in ('espera', 'jogo', 'fim')),
  semente int not null default floor(random() * 2147483647)::int,
  criada timestamptz not null default now(),
  atualizada timestamptz not null default now()
);
create index if not exists salas_estado_idx on public.salas (estado, atualizada desc);

create table if not exists public.sala_jogadores (
  sala_id uuid not null references public.salas (id) on delete cascade,
  jogador_id uuid not null references public.jogadores (id) on delete cascade,
  pronto boolean not null default false,
  entrou timestamptz not null default now(),
  primary key (sala_id, jogador_id)
);

-- o time de cada jogador em cada rodada da partida (e a vida depois da luta)
create table if not exists public.rodadas (
  sala_id uuid not null references public.salas (id) on delete cascade,
  rodada int not null,
  jogador_id uuid not null references public.jogadores (id) on delete cascade,
  time jsonb not null default '[]'::jsonb,
  nivel int not null default 1,
  hp int not null default 100,
  hp_final int,
  criada timestamptz not null default now(),
  primary key (sala_id, rodada, jogador_id)
);

create table if not exists public.clas (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (char_length(nome) between 3 and 20),
  tag text not null unique check (tag ~ '^[A-Z0-9]{2,4}$'),
  emblema int not null default 6,
  cor text not null default '#e2384e',
  nivel int not null default 1,
  xp int not null default 0,
  respeito int not null default 0,
  banco int not null default 0,
  dono uuid references public.jogadores (id) on delete set null,
  criado timestamptz not null default now()
);

create table if not exists public.cla_membros (
  jogador_id uuid primary key references public.jogadores (id) on delete cascade,
  cla_id uuid not null references public.clas (id) on delete cascade,
  cargo text not null default 'Membro',
  contrib int not null default 0,
  entrou timestamptz not null default now()
);
create index if not exists cla_membros_cla_idx on public.cla_membros (cla_id);

create table if not exists public.cla_log (
  id bigint generated always as identity primary key,
  cla_id uuid not null references public.clas (id) on delete cascade,
  txt text not null check (char_length(txt) <= 120),
  criado timestamptz not null default now()
);
create index if not exists cla_log_cla_idx on public.cla_log (cla_id, criado desc);

-- ---------- segurança (RLS) ----------
alter table public.jogadores enable row level security;
alter table public.salas enable row level security;
alter table public.sala_jogadores enable row level security;
alter table public.rodadas enable row level security;
alter table public.clas enable row level security;
alter table public.cla_membros enable row level security;
alter table public.cla_log enable row level security;

do $$ begin
  -- jogadores: todos veem; cada um cria e edita só o seu
  create policy jog_ver on public.jogadores for select to authenticated using (true);
  create policy jog_criar on public.jogadores for insert to authenticated with check (id = (select auth.uid()));
  create policy jog_editar on public.jogadores for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
  -- salas: todos veem; o dono cria, edita e apaga
  create policy sala_ver on public.salas for select to authenticated using (true);
  create policy sala_criar on public.salas for insert to authenticated with check (dono = (select auth.uid()));
  create policy sala_editar on public.salas for update to authenticated using (dono = (select auth.uid())) with check (dono = (select auth.uid()));
  create policy sala_apagar on public.salas for delete to authenticated using (dono = (select auth.uid()));
  -- vagas: todos veem; você entra, fica pronto e sai; o dono da sala pode tirar alguém
  create policy vaga_ver on public.sala_jogadores for select to authenticated using (true);
  create policy vaga_entrar on public.sala_jogadores for insert to authenticated with check (jogador_id = (select auth.uid()));
  create policy vaga_editar on public.sala_jogadores for update to authenticated using (jogador_id = (select auth.uid())) with check (jogador_id = (select auth.uid()));
  create policy vaga_sair on public.sala_jogadores for delete to authenticated using (
    jogador_id = (select auth.uid()) or exists (select 1 from public.salas s where s.id = sala_id and s.dono = (select auth.uid())));
  -- rodadas: quem está na sala vê; cada um grava só o seu time
  create policy rod_ver on public.rodadas for select to authenticated using (
    exists (select 1 from public.sala_jogadores v where v.sala_id = rodadas.sala_id and v.jogador_id = (select auth.uid())));
  create policy rod_gravar on public.rodadas for insert to authenticated with check (jogador_id = (select auth.uid()));
  create policy rod_editar on public.rodadas for update to authenticated using (jogador_id = (select auth.uid())) with check (jogador_id = (select auth.uid()));
  -- clãs: todos veem; quem cria vira dono; os membros atualizam nível, xp e respeito
  create policy cla_ver on public.clas for select to authenticated using (true);
  create policy cla_criar on public.clas for insert to authenticated with check (dono = (select auth.uid()));
  create policy cla_editar on public.clas for update to authenticated using (
    exists (select 1 from public.cla_membros m where m.cla_id = clas.id and m.jogador_id = (select auth.uid())));
  create policy mem_ver on public.cla_membros for select to authenticated using (true);
  create policy mem_entrar on public.cla_membros for insert to authenticated with check (jogador_id = (select auth.uid()));
  create policy mem_editar on public.cla_membros for update to authenticated using (jogador_id = (select auth.uid())) with check (jogador_id = (select auth.uid()));
  create policy mem_sair on public.cla_membros for delete to authenticated using (jogador_id = (select auth.uid()));
  create policy log_ver on public.cla_log for select to authenticated using (true);
  create policy log_gravar on public.cla_log for insert to authenticated with check (
    exists (select 1 from public.cla_membros m where m.cla_id = cla_log.cla_id and m.jogador_id = (select auth.uid())));
exception when duplicate_object then null;
end $$;

-- clã cheio: no máximo 10 + 2 por nível
create or replace function public.cla_tem_vaga() returns trigger language plpgsql security definer set search_path = '' as $$
declare n int; cap int;
begin
  select count(*) into n from public.cla_membros where cla_id = new.cla_id;
  select 10 + 2 * nivel into cap from public.clas where id = new.cla_id;
  if n >= cap then raise exception 'O clã está cheio.'; end if;
  return new;
end $$;
drop trigger if exists cla_tem_vaga on public.cla_membros;
create trigger cla_tem_vaga before insert on public.cla_membros for each row execute function public.cla_tem_vaga();

-- sala com no máximo 8 jogadores e só enquanto espera
create or replace function public.sala_tem_vaga() returns trigger language plpgsql security definer set search_path = '' as $$
declare n int; est text;
begin
  select count(*) into n from public.sala_jogadores where sala_id = new.sala_id;
  select estado into est from public.salas where id = new.sala_id;
  if est is distinct from 'espera' then raise exception 'A partida já começou.'; end if;
  if n >= 8 then raise exception 'A sala está cheia.'; end if;
  return new;
end $$;
drop trigger if exists sala_tem_vaga on public.sala_jogadores;
create trigger sala_tem_vaga before insert on public.sala_jogadores for each row execute function public.sala_tem_vaga();

-- avisos em tempo real das tabelas do lobby e da partida
do $$ begin
  alter publication supabase_realtime add table public.salas, public.sala_jogadores, public.rodadas;
exception when duplicate_object then null;
end $$;
