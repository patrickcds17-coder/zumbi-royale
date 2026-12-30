-- Estrutura do banco (Supabase). O jogo so usa as funcoes publicas; as tabelas ficam fechadas.
create schema jogo;
revoke all on schema jogo from public, anon, authenticated;

create table jogo.perfis (
  id uuid primary key references auth.users(id) on delete cascade,
  apelido text not null default 'Jogador' check (char_length(apelido) between 1 and 12),
  tro int not null default 0 check (tro >= 0),
  win int not null default 0 check (win >= 0),
  games int not null default 0 check (games >= 0),
  kills int not null default 0 check (kills >= 0),
  importado boolean not null default false,
  criado timestamptz not null default now()
);
create table jogo.lutadores (
  perfil uuid not null references jogo.perfis(id) on delete cascade,
  ch text not null check (ch ~ '^[[:alpha:]]{2,12}$'),
  x int not null default 0 check (x >= 0),
  s smallint not null default 0 check (s between 0 and 3),
  w int not null default 0 check (w >= 0),
  primary key (perfil, ch)
);
create table jogo.partidas (
  id uuid not null,
  perfil uuid not null references jogo.perfis(id) on delete cascade,
  em timestamptz not null default now(),
  ch text not null, md smallint not null, mp smallint, lugar smallint not null, ki int not null,
  tro int not null, x int not null, mira text, toque boolean,
  primary key (id, perfil)
);
create index on jogo.partidas (perfil, em desc);
create table jogo.segredos (nome text primary key, hash text not null);
alter table jogo.perfis enable row level security;
alter table jogo.lutadores enable row level security;
alter table jogo.partidas enable row level security;
alter table jogo.segredos enable row level security;

-- experiencia total para chegar ao nivel n+1: 30 * n * (n+1), igual ao jogo
create function jogo.nivel(x int) returns int language sql immutable set search_path = '' as
$$ select floor((sqrt(1 + 4 * x / 30.0) - 1) / 2 + 1e-9)::int + 1 $$;

create function jogo.ver(u uuid) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('apelido', p.apelido, 'tro', p.tro, 'win', p.win, 'games', p.games, 'kills', p.kills, 'importado', p.importado,
    'ch', coalesce((select jsonb_object_agg(l.ch, jsonb_build_object('x', l.x, 's', l.s, 'w', l.w)) from jogo.lutadores l where l.perfil = p.id), '{}'::jsonb))
  from jogo.perfis p where p.id = u $$;

create function jogo.limpo(t text) returns text language sql immutable set search_path = '' as
$$ select coalesce(nullif(btrim(left(btrim(regexp_replace(coalesce(t, ''), '[[:cntrl:]<>]', '', 'g')), 12)), ''), 'Jogador') $$;

-- entra: cria o perfil na primeira vez e devolve o progresso
create function public.conta_entrar(apelido text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid();
begin
  if u is null then raise exception 'sem conta' using errcode = '28000'; end if;
  insert into jogo.perfis (id, apelido) values (u, jogo.limpo(conta_entrar.apelido)) on conflict do nothing;
  return jogo.ver(u);
end $$;

create function public.conta_apelido(apelido text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'sem conta' using errcode = '28000'; end if;
  update jogo.perfis p set apelido = jogo.limpo(conta_apelido.apelido) where p.id = auth.uid();
end $$;

-- visual: so se o nivel daquele lutador permitir
create function public.conta_visual(lutador text, visual int) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); n int;
begin
  if u is null then raise exception 'sem conta' using errcode = '28000'; end if;
  if visual is null or visual not between 0 and 3 then raise exception 'visual invalido'; end if;
  select jogo.nivel(l.x) into n from jogo.lutadores l where l.perfil = u and l.ch = lutador;
  if coalesce(n, 1) < (array[1, 2, 4, 7])[visual + 1] then raise exception 'visual bloqueado'; end if;
  update jogo.lutadores l set s = visual where l.perfil = u and l.ch = lutador;
end $$;

-- traz o progresso do aparelho uma unica vez, com limites, somando ao que ja existe
create function public.conta_importar(d jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); k text; v jsonb; q int := 0;
begin
  if u is null then raise exception 'sem conta' using errcode = '28000'; end if;
  if d is null or jsonb_typeof(d) <> 'object' or pg_column_size(d) > 8000 then raise exception 'dados invalidos'; end if;
  update jogo.perfis p set importado = true,
    tro = p.tro + jogo.num(d->'tro', 300), win = p.win + jogo.num(d->'win', 50), games = p.games + jogo.num(d->'games', 500), kills = p.kills + jogo.num(d->'kills', 1000)
    where p.id = u and not p.importado;
  if not found then return jogo.ver(u); end if;
  if jsonb_typeof(d->'ch') = 'object' then
    for k, v in select * from jsonb_each(d->'ch') loop
      if k !~ '^[[:alpha:]]{2,12}$' or jsonb_typeof(v) <> 'object' then continue; end if;
      q := q + 1; exit when q > 40;
      insert into jogo.lutadores as l (perfil, ch, x, w) values (u, k, jogo.num(v->'x', 1260), jogo.num(v->'w', 50))
        on conflict (perfil, ch) do update set x = l.x + excluded.x, w = l.w + excluded.w;
      update jogo.lutadores l set s = jogo.num(v->'s', 3) where l.perfil = u and l.ch = k and jogo.nivel(l.x) >= (array[1, 2, 4, 7])[jogo.num(v->'s', 3) + 1];
    end loop;
  end if;
  return jogo.ver(u);
end $$;

create function jogo.num(v jsonb, teto int) returns int language sql immutable set search_path = '' as
$$ select case when jsonb_typeof(v) = 'number' then least(teto, greatest(0, floor((v #>> '{}')::numeric)))::int else 0 end $$;

-- apaga a conta e tudo que esta ligado a ela
create function public.conta_apagar() returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'sem conta' using errcode = '28000'; end if;
  delete from auth.users where id = auth.uid();
end $$;

-- premio: so o servidor das partidas tem a chave. A mesma partida nunca conta duas vezes.
create function public.partida_premiar(chave text, partida uuid, pessoa uuid, r jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare t int := (r->>'t')::int; e int := (r->>'x')::int; c text := r->>'ch'; lugar int := (r->>'pl')::int; ki int := (r->>'ki')::int; a int; b int; antes int;
begin
  if chave is null or not exists (select 1 from jogo.segredos s where s.hash = encode(sha256(convert_to(chave, 'UTF8')), 'hex')) then raise exception 'negado' using errcode = '42501'; end if;
  if t is null or e is null or lugar is null or ki is null or c is null or t not between -10 and 10 or e not between 0 and 400 or lugar not between 1 and 10 or ki not between 0 and 60 then raise exception 'resultado invalido'; end if;
  select p.tro into antes from jogo.perfis p where p.id = pessoa for update;
  if not found then return null; end if;
  t := greatest(t, -antes);
  insert into jogo.partidas (id, perfil, ch, md, mp, lugar, ki, tro, x, mira, toque)
    values (partida, pessoa, c, (r->>'md')::smallint, (r->>'mp')::smallint, lugar, ki, t, e, left(r->>'mira', 4), (r->>'toque')::boolean) on conflict do nothing;
  if not found then return jsonb_build_object('repetida', true, 'perfil', jogo.ver(pessoa)); end if;
  select jogo.nivel(l.x) into a from jogo.lutadores l where l.perfil = pessoa and l.ch = c;
  insert into jogo.lutadores as l (perfil, ch, x, w) values (pessoa, c, e, (lugar = 1)::int)
    on conflict (perfil, ch) do update set x = l.x + excluded.x, w = l.w + excluded.w returning jogo.nivel(l.x) into b;
  update jogo.perfis p set tro = p.tro + t, games = p.games + 1, kills = p.kills + ki, win = p.win + (lugar = 1)::int where p.id = pessoa;
  return jsonb_build_object('t', t, 'x', e, 'antes', coalesce(a, 1), 'nivel', b, 'perfil', jogo.ver(pessoa));
end $$;

revoke all on all functions in schema jogo from public, anon, authenticated;
revoke all on function public.conta_entrar(text), public.conta_apelido(text), public.conta_visual(text, int), public.conta_importar(jsonb), public.conta_apagar(), public.partida_premiar(text, uuid, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.conta_entrar(text), public.conta_apelido(text), public.conta_visual(text, int), public.conta_importar(jsonb), public.conta_apagar() to authenticated;
grant execute on function public.partida_premiar(text, uuid, uuid, jsonb) to anon;
