create table public.listas (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  criado_em timestamptz not null default now()
);

create table public.participantes (
  id uuid primary key default gen_random_uuid(),
  lista_id uuid not null references public.listas (id) on delete cascade,
  nome text not null check (char_length(trim(nome)) between 1 and 40),
  -- Foto pequena do avatar, em data URL; null = mostra a inicial
  foto text check (foto like 'data:image/%' and char_length(foto) < 60000),
  -- Chave Pix, mostrada na aba Acerto
  pix text check (char_length(pix) between 1 and 100),
  criado_em timestamptz not null default now()
);

-- Impede "Ana" e "ana" na mesma lista
create unique index participantes_nome_unico
  on public.participantes (lista_id, lower(trim(nome)));

create table public.itens (
  id uuid primary key default gen_random_uuid(),
  lista_id uuid not null references public.listas (id) on delete cascade,
  nome text not null check (char_length(trim(nome)) between 1 and 100),
  quantidade text not null default '',
  responsavel_id uuid references public.participantes (id) on delete set null,
  comprado boolean not null default false,
  refeicao text check (refeicao in ('ceia', 'cafe', 'almoco', 'jantar')),
  -- true = checklist do que levar de casa; false = lista de compras
  para_levar boolean not null default false,
  -- Categoria do que levar; null = Outros
  categoria text check (categoria in ('cozinha', 'festa', 'praia', 'cama_banho', 'lazer', 'saude_limpeza')),
  criado_em timestamptz not null default now()
);

create table public.pagamentos (
  id uuid primary key default gen_random_uuid(),
  lista_id uuid not null references public.listas (id) on delete cascade,
  -- Sem cascade: não dá para apagar quem já registrou pagamento
  participante_id uuid not null references public.participantes (id),
  descricao text not null default '',
  valor_centavos integer not null check (valor_centavos > 0),
  -- Quem divide esta compra; null = todos
  dividido_por uuid[] check (cardinality(dividido_por) > 0),
  criado_em timestamptz not null default now()
);

-- Quadro de avisos do grupo
create table public.avisos (
  id uuid primary key default gen_random_uuid(),
  lista_id uuid not null references public.listas (id) on delete cascade,
  titulo text not null default '' check (char_length(titulo) <= 40),
  texto text not null check (char_length(trim(texto)) between 1 and 400),
  criado_em timestamptz not null default now()
);

-- Código da lista, enviado pelo app no cabeçalho x-lista-id
create function public.lista_da_requisicao() returns text
language sql stable set search_path = ''
as $$
  select nullif(current_setting('request.headers', true), '')::json ->> 'x-lista-id'
$$;

alter table public.listas enable row level security;
alter table public.participantes enable row level security;
alter table public.itens enable row level security;
alter table public.pagamentos enable row level security;
alter table public.avisos enable row level security;

grant usage on schema public to anon;
grant select on public.listas to anon;
grant select, insert, update, delete
  on public.participantes, public.itens, public.pagamentos, public.avisos to anon;

create policy "ler a lista do link" on public.listas
  for select to anon
  using (id::text = public.lista_da_requisicao());

create policy "acesso pelo link" on public.participantes
  for all to anon
  using (lista_id::text = public.lista_da_requisicao())
  with check (lista_id::text = public.lista_da_requisicao());

create policy "acesso pelo link" on public.itens
  for all to anon
  using (lista_id::text = public.lista_da_requisicao())
  with check (lista_id::text = public.lista_da_requisicao());

create policy "acesso pelo link" on public.pagamentos
  for all to anon
  using (lista_id::text = public.lista_da_requisicao())
  with check (lista_id::text = public.lista_da_requisicao());

create policy "acesso pelo link" on public.avisos
  for all to anon
  using (lista_id::text = public.lista_da_requisicao())
  with check (lista_id::text = public.lista_da_requisicao());

-- Tempo real: avisa "algo mudou" no canal da lista, sem mandar os dados
create function public.avisar_mudanca() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform realtime.send(
    '{}'::jsonb,
    'mudou',
    'lista:' || coalesce(new.lista_id, old.lista_id)::text,
    false
  );
  return null;
end;
$$;

create trigger avisar_mudanca after insert or update or delete
  on public.participantes for each row execute function public.avisar_mudanca();
create trigger avisar_mudanca after insert or update or delete
  on public.itens for each row execute function public.avisar_mudanca();
create trigger avisar_mudanca after insert or update or delete
  on public.pagamentos for each row execute function public.avisar_mudanca();
create trigger avisar_mudanca after insert or update or delete
  on public.avisos for each row execute function public.avisar_mudanca();
