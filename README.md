# Lista de compras do Ano Novo

App web para o nosso grupo organizar o Ano Novo na praia: o que comprar, o que levar de casa, quem pagou o quê e, no fim, quem deve quanto para quem. Tudo atualiza em tempo real no celular de todo mundo.

Projeto pessoal, feito para um grupo de amigos. Não é um modelo para reutilizar, e o código não tem licença de uso.

## O que tem

**Entrada**

- Cada pessoa abre o link do grupo e toca no próprio nome. Não há login nem senha.
- O link leva o código da lista. Sem ele, nada aparece.

**Compras**

- Itens separados por refeição: Ceia, Café da manhã, Almoço, Jantar e Outros.
- Marcar como comprado, escolher quem leva, editar e apagar.

**Levar**

- Checklist do que levar de casa, por categoria, com quem vai levar cada coisa.
- Quadro de avisos do grupo, que passa sozinho.

**Pagamentos**

- Quem pagou, quanto e quem participou de cada compra.

**Acerto**

- Quanto cabe a cada um e quais transferências zeram as contas.
- Marcar cada transferência como paga. Uma compra nova depois disso cobra só a diferença.
- Chaves Pix com botão de copiar e resumo pronto para o WhatsApp.

Tudo o que é apagado pode ser desfeito por alguns segundos.

## Como o acerto é calculado

- Todo valor é inteiro em centavos, nunca ponto flutuante.
- Cada compra é dividida igualmente entre quem participou dela. Sem escolha, são todos.
- Compras do mesmo grupo de pessoas são somadas antes de dividir. Os centavos que sobram vão um para cada pessoa, na ordem de cadastro.
- Quem mais deve paga para quem mais tem a receber, até zerar.

O cálculo fica em `src/lib/acerto.ts`, com testes em `src/lib/acerto.test.ts`.

## Tecnologia

- Vite, React e TypeScript, com CSS puro
- Supabase para o banco e o tempo real
- Vitest para os testes do acerto
- Vercel para a publicação: cada envio para este repositório publica o app

## Comandos

```bash
npm install
npm run dev
npm test
npm run build
```

O app precisa de um `.env.local` com as variáveis listadas em `.env.example`. A chave secreta do Supabase nunca entra no projeto.
