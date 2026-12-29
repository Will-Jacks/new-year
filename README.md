# Lista de Compras do Ano Novo

App web para um grupo montar a lista de compras do Ano Novo, ver tudo atualizado em tempo real, registrar quanto cada um passou no cartão e, no fim, saber quem deve quanto para quem.

> **Para o Claude Code:** este README é a especificação. Siga a ordem de "Etapas" e pare ao fim de cada uma para eu testar. Prefira a solução mais simples e não adicione nada da seção "Fora do escopo". O prazo é curto: a festa é em 31/12/2026.

## Como funciona

1. Eu crio a lista uma vez no Supabase e mando o link no grupo.
2. A pessoa abre o link no celular e toca no próprio nome, ou adiciona o nome se ainda não estiver lá. Não há login nem senha.
3. Todos adicionam itens, dizem quem vai levar e marcam o que já foi comprado.
4. Quem passar o cartão registra o valor total da compra.
5. A aba "Acerto" divide tudo igualmente e mostra as transferências necessárias.

## Stack

- Vite + React + TypeScript
- `@supabase/supabase-js` (Postgres + Realtime Broadcast), plano grátis
- CSS puro, sem biblioteca de componentes
- Vitest, só para o cálculo do acerto
- Deploy na Vercel, plano grátis

Não há backend próprio.

## Telas

Pensado primeiro para celular (largura de 360 px), em português, com quatro abas embaixo.

### Entrada: "Quem é você?"

- Mostra os participantes já cadastrados e um campo para adicionar um nome novo.
- A escolha fica no `localStorage`, separada por lista. Deve ser possível trocar depois.
- Avisar que cada nome cadastrado entra na divisão dos custos, para ninguém se cadastrar duas vezes.
- Se o link não tiver um código válido, mostrar "Link inválido. Peça o link no grupo."

### Lista

- Campo no topo para adicionar item: nome e quantidade (texto livre, como "2 kg" ou "3 pacotes").
- Cada item tem um checkbox de comprado, nome, quantidade e responsável (opcional).
- Editar e apagar item. Apagar pede confirmação.
- Itens separados por refeição: Ceia, Café da manhã, Almoço, Jantar e, se não tiver refeição, Outros.
- Comprados vão para o fim da sua refeição, riscados.
- Contador, por exemplo: "7 de 15 comprados".

### Levar

- Checklist do que o grupo leva de casa (como a AirFryer), separado da lista de compras.
- Quadro de avisos do grupo no topo, que passa sozinho até alguém tocar. Dá para adicionar, editar e apagar.
- Cada item tem um checkbox de separado, nome, quantidade e quem vai levar.
- Mesmo funcionamento da Lista, separado por categoria: Cozinha e bar, Decoração e festa, Praia, Cama e banho, Som e jogos, Saúde e limpeza e Outros. As categorias vazias também aparecem, para lembrar o que falta.

### Pagamentos

- Registrar quem pagou, descrição (como "Carnes no Atacadão") e valor em reais.
- O valor é o **total da compra**, não o preço de cada item. Um pagamento não fica ligado a itens.
- O campo de valor aceita `1.234,56` e `1234,56`.
- Marcar quem participou da compra. O padrão é todos, inclusive quem entrar na lista depois.
- Editar e apagar pagamento, com confirmação ao apagar.
- Mostrar o total geral.

### Acerto

- Total gasto e quanto cabe a cada um (só o total, se alguma compra não for de todos).
- Por pessoa: quanto pagou, sua parte e o saldo.
- Transferências sugeridas, por exemplo: "Caio paga R$ 120,00 para Ana".
- Chave Pix de quem tem uma em `participantes.pix`, com botão de copiar. É cadastrada direto no banco.
- Botão "Copiar resumo" com um texto pronto para o WhatsApp.

## Regras do acerto

Implementar como função pura em `src/lib/acerto.ts`, sem React nem Supabase.

- Todo valor é **inteiro em centavos**. Nunca usar ponto flutuante para dinheiro.
- Cada compra é dividida igualmente entre quem participou dela, inclusive quem não pagou nada. Sem escolha, são todos.
- Compras do mesmo grupo de pessoas são somadas antes de dividir.
- Se sobrarem centavos, distribuir um centavo por pessoa, na ordem de `criado_em` e depois `id`. A soma das partes deve ser exatamente o total.
- Saldo = quanto pagou − sua parte. Positivo recebe, negativo paga.
- Transferências: repetidamente, quem mais deve paga para quem mais tem a receber, no menor dos dois valores, até zerar. Isso dá no máximo `participantes − 1` transferências.

### Testes obrigatórios

| Caso | Resultado esperado |
|---|---|
| Ana 300,00; Bruno 120,00; Caio 0; Duda 60,00 | Parte de 120,00. Caio paga 120,00 para Ana; Duda paga 60,00 para Ana |
| Ana 100,00; Bruno 0; Caio 0 | Partes de 33,34, 33,33 e 33,33. Bruno e Caio pagam 33,33 cada para Ana |
| Todos pagaram o mesmo valor | Nenhuma transferência |
| Ana 400,00 de todos; Bruno 60,00 só de Bruno e Caio (com Duda na lista) | Partes de 100,00, 130,00, 130,00 e 100,00 |
| Nenhum pagamento, ou nenhum participante | Nenhuma transferência e nenhum erro |

Em todos os casos, a soma dos saldos deve ser zero.

## Banco de dados

Salvar em `supabase/schema.sql` e rodar no SQL Editor do Supabase.

```sql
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
```

Depois, criar a lista e guardar o `id` retornado:

```sql
insert into public.listas (nome) values ('Ano Novo 2027') returning id;
```

## Acesso e tempo real

- O link é `https://<app>/#<id-da-lista>`. O código vai depois do `#` para não aparecer nos logs do servidor.
- Quem tem o link pode ler e editar tudo. Quem não tem não consegue listar nem descobrir listas. Isso basta para uma lista de compras, mas não para dados sensíveis.
- Criar o cliente Supabase com `global.headers` contendo `x-lista-id`, depois de validar que o código é um UUID.
- Assinar o canal público `lista:<id>` e ouvir o evento de broadcast `mudou`. Ao receber, buscar os dados de novo. Não usar `postgres_changes`: ele não enxerga o cabeçalho usado nas políticas.
- Buscar de novo também quando o canal reconectar e quando a aba voltar a ficar visível, porque o celular derruba a conexão em segundo plano.
- Atualizar só os campos alterados (por exemplo, apenas `comprado`), para duas pessoas não sobrescreverem mudanças diferentes no mesmo item.
- Se uma gravação falhar, mostrar o erro e manter o que a pessoa digitou.

## Configuração

1. Criar um projeto no [Supabase](https://supabase.com) e rodar o SQL acima.
2. Em Realtime > Settings, conferir se o acesso público aos canais está permitido.
3. Criar o `.env.local`:

```bash
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxx
```

4. Rodar:

```bash
npm install
npm run dev
npm test
```

A chave publicável pode ficar no frontend, pois quem protege os dados são as políticas RLS. A chave secreta (`sb_secret_...` ou `service_role`) **nunca** entra no projeto. O `.env.local` deve estar no `.gitignore`.

No deploy, cadastrar as mesmas duas variáveis na Vercel.

## Etapas

1. **Base:** projeto Vite, cliente Supabase, leitura do código no link e tela "Quem é você?".
2. **Lista em tempo real:** itens completos. Testar com duas janelas abertas. **Publicar já nesta etapa**, para o grupo começar a usar.
3. **Pagamentos:** registrar, editar e apagar.
4. **Acerto:** escrever os testes da tabela primeiro, depois a função e a tela.
5. **Revisão no celular:** conferir em um aparelho real, incluindo bloquear a tela e voltar.

## Pronto quando

- [ ] Uma mudança em um celular aparece no outro em poucos segundos, sem recarregar.
- [ ] Recarregar a página não perde nada.
- [ ] Abrir sem código, ou com um código errado, não mostra dados de nenhuma lista.
- [ ] Os testes do acerto passam.
- [ ] O resumo copiado fica legível no WhatsApp.

## Fora do escopo

Login, criar listas pela interface, preço por item, divisão com pesos diferentes, parcelas, pagamento por Pix dentro do app, modo offline, notificações e categorias criadas pela interface.

## Atenção

No plano grátis, o Supabase pausa o projeto após cerca de uma semana com pouca atividade. Façam o acerto e copiem o resumo logo depois da festa. Se pausar, dá para reativar pelo painel.
