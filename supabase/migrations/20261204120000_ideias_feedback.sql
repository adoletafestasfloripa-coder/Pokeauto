-- =====================================================================
--  POKÉ AUTO CHESS: mural de ideias e feedback
--  · ideias: qualquer jogador sugere uma atualização; todos veem e curtem.
--    As mais curtidas entram no jogo. O estado (aberta / planejada / feita)
--    e a resposta do dev só mudam pelo painel do Supabase.
--  · ideia_curtidas: uma curtida por jogador por ideia. O total fica em
--    ideias.curtidas, mantido por gatilho (ninguém edita na mão).
--  · feedbacks: mensagem privada para o dev (bug, sugestão, elogio).
--    Cada um só vê os próprios.
--  Limites contra spam: 3 ideias e 5 feedbacks por jogador a cada 24 h.
-- =====================================================================

create table if not exists public.ideias (
  id uuid primary key default gen_random_uuid(),
  autor uuid not null references public.jogadores (id) on delete cascade,
  autor_nome text not null default 'Treinador' check (char_length(autor_nome) between 1 and 24),
  titulo text not null check (char_length(titulo) between 4 and 80),
  texto text not null default '' check (char_length(texto) <= 400),
  categoria text not null default 'outro' check (categoria in ('modo', 'pokemon', 'visual', 'balanceamento', 'outro')),
  estado text not null default 'aberta' check (estado in ('aberta', 'planejada', 'feita')),
  resposta text check (char_length(resposta) <= 300),
  curtidas int not null default 0,
  criada timestamptz not null default now()
);
create index if not exists ideias_curtidas_idx on public.ideias (curtidas desc, criada desc);
create index if not exists ideias_autor_idx on public.ideias (autor, criada desc);

create table if not exists public.ideia_curtidas (
  ideia_id uuid not null references public.ideias (id) on delete cascade,
  jogador_id uuid not null references public.jogadores (id) on delete cascade,
  criada timestamptz not null default now(),
  primary key (ideia_id, jogador_id)
);
create index if not exists ideia_curtidas_jogador_idx on public.ideia_curtidas (jogador_id);

create table if not exists public.feedbacks (
  id uuid primary key default gen_random_uuid(),
  autor uuid not null references public.jogadores (id) on delete cascade,
  autor_nome text not null default 'Treinador' check (char_length(autor_nome) between 1 and 24),
  tipo text not null default 'sugestao' check (tipo in ('bug', 'sugestao', 'elogio', 'outro')),
  texto text not null check (char_length(texto) between 3 and 600),
  versao text check (char_length(versao) <= 20),
  idioma text check (char_length(idioma) <= 10),
  criado timestamptz not null default now()
);
create index if not exists feedbacks_autor_idx on public.feedbacks (autor, criado desc);

alter table public.ideias enable row level security;
alter table public.ideia_curtidas enable row level security;
alter table public.feedbacks enable row level security;

do $$ begin
  create policy ideia_ver on public.ideias for select to authenticated using (true);
  create policy ideia_criar on public.ideias for insert to authenticated with check (autor = (select auth.uid()));
  create policy ideia_apagar on public.ideias for delete to authenticated using (autor = (select auth.uid()));
  create policy curtida_ver on public.ideia_curtidas for select to authenticated using (true);
  create policy curtida_dar on public.ideia_curtidas for insert to authenticated with check (jogador_id = (select auth.uid()));
  create policy curtida_tirar on public.ideia_curtidas for delete to authenticated using (jogador_id = (select auth.uid()));
  create policy fb_criar on public.feedbacks for insert to authenticated with check (autor = (select auth.uid()));
  create policy fb_ver on public.feedbacks for select to authenticated using (autor = (select auth.uid()));
exception when duplicate_object then null; end $$;

-- ideia nova: campos que só o servidor define + limite de 3 por dia
create or replace function public.ideia_nova() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.ideias where autor = new.autor and criada > now() - interval '24 hours') >= 3 then
    raise exception 'limite_ideias';
  end if;
  new.curtidas := 0; new.estado := 'aberta'; new.resposta := null; new.criada := now();
  return new;
end $$;
drop trigger if exists ideia_nova on public.ideias;
create trigger ideia_nova before insert on public.ideias for each row execute function public.ideia_nova();

-- total de curtidas
create or replace function public.ideia_contar() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then update public.ideias set curtidas = curtidas + 1 where id = new.ideia_id;
  else update public.ideias set curtidas = greatest(0, curtidas - 1) where id = old.ideia_id; end if;
  return null;
end $$;
drop trigger if exists ideia_contar on public.ideia_curtidas;
create trigger ideia_contar after insert or delete on public.ideia_curtidas for each row execute function public.ideia_contar();

-- feedback: limite de 5 por dia
create or replace function public.feedback_novo() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.feedbacks where autor = new.autor and criado > now() - interval '24 hours') >= 5 then
    raise exception 'limite_feedback';
  end if;
  new.criado := now();
  return new;
end $$;
drop trigger if exists feedback_novo on public.feedbacks;
create trigger feedback_novo before insert on public.feedbacks for each row execute function public.feedback_novo();

revoke execute on function public.ideia_nova() from public, anon, authenticated;
revoke execute on function public.ideia_contar() from public, anon, authenticated;
revoke execute on function public.feedback_novo() from public, anon, authenticated;
