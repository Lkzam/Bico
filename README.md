<div align="center">

<img src="img/Bico logo laranja.svg" alt="Bico" width="88" />

# Bico

**Marketplace de trabalhos pontuais com pagamento em escrow via PIX.**

A empresa paga antes, o dinheiro fica retido até a entrega ser aprovada e o profissional saca direto na chave PIX.

[![CI](https://github.com/Lkzam/Bico/actions/workflows/ci.yml/badge.svg)](https://github.com/Lkzam/Bico/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js_16-000?logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript_strict-3178C6?logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase_·_Postgres-3FCF8E?logo=supabase&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?logo=vitest&logoColor=white)

**[🌐 Ver no ar](https://bico-jobs.vercel.app)** · [Arquitetura](#arquitetura) · [Decisões de engenharia](#decisões-de-engenharia) · [Como rodar](#como-rodar) · [Limitações](#limitações-conhecidas)

</div>

<table>
  <tr>
    <td width="72%"><img src="docs/screenshots/landing.png" alt="Landing do Bico no desktop" /></td>
    <td width="28%"><img src="docs/screenshots/mobile.png" alt="Landing do Bico no celular" /></td>
  </tr>
</table>

<div align="center">

| 🧪 **63** testes automatizados | 🗄️ **18** migrations SQL | ⚙️ **15** funções Postgres | 🔌 **36** rotas de API |
|:---:|:---:|:---:|:---:|

</div>

---

## O problema

Contratar alguém para um trabalho curto (uma arte, uma planilha, um conserto) tem um risco dos dois lados: quem contrata tem medo de pagar e não receber, e quem trabalha tem medo de entregar e não ser pago.

O Bico resolve isso com **escrow**: o pagamento da empresa fica retido na plataforma e só é liberado para o profissional quando a entrega é aprovada. Se ninguém responde, o sistema aprova sozinho. Se há desacordo, abre-se uma disputa que um administrador arbitra.

![Como funciona](docs/screenshots/como-funciona.png)

### O caminho do dinheiro

```mermaid
stateDiagram-v2
    direction LR
    [*] --> open: empresa publica
    open --> in_progress: profissional aceita
    in_progress --> delivered: entrega o arquivo
    delivered --> payment_received: empresa paga o PIX<br/>(fica retido em escrow)
    payment_received --> completed: empresa aprova<br/>ou cron aprova sozinho
    payment_received --> disputed: empresa contesta
    disputed --> completed: admin libera
    completed --> [*]: 93% creditado → saque PIX
```

O arquivo entregue só fica disponível para a empresa **depois do pagamento**, e o dinheiro só chega ao profissional **depois da aprovação**. Nenhum dos lados fica exposto. No modo *contrato*, o pagamento é feito antes, pelo valor total, e liberado etapa por etapa.

Cada transição que mexe em dinheiro é **atômica e idempotente**: rodar a mesma transição duas vezes (um webhook repetido, por exemplo) não credita duas vezes.

## Funcionalidades

- **Três modos de contratação:** *rápido* (o primeiro profissional compatível que aceita fica com o trabalho), *propostas* (a empresa escolhe por valor e prazo) e *contrato* (etapas/milestones pagas antecipadamente e liberadas uma a uma).
- **Pagamento em escrow** por PIX (Efí Bank, com mTLS), atrás de uma interface `PaymentGateway`. Também há uma integração de cartão (Pagar.me) já implementada, mas desligada: ela só é ativada por variável de ambiente.
- **Saque via PIX** do saldo do profissional.
- **Aprovação automática** por cron quando a empresa não responde no prazo.
- **Disputas** com arbitragem no painel admin (liberar ou estornar, inclusive por etapa).
- **Tesouraria:** relatório financeiro e ledger para conciliar o dinheiro retido.
- **Chat em tempo real** entre empresa e profissional (Supabase Realtime), com arquivos protegidos por RLS.
- **Avaliações** dos dois lados (1 a 5 estrelas).
- **Suporte com IA** (Groq, Llama 3.3) sobre uma base de conhecimento do produto.

![Taxas](docs/screenshots/taxas.png)

## Arquitetura

```mermaid
flowchart LR
    U[Navegador] -->|Next.js App Router| APP[Route Handlers<br/>Vercel]
    APP -->|RLS / service_role| DB[(Supabase<br/>Postgres + Realtime + Storage)]
    APP -->|cobrança e saque PIX · mTLS| EFI[Efí Bank]
    APP -.->|cartão · desligado| PGM[Pagar.me]
    EFI -->|webhook ?token| APP
    CRON[Vercel Cron] -->|auto-aprovação| APP
    APP --> AUX[Groq · Resend · Upstash · Sentry]
```

| Camada | Tecnologia |
|---|---|
| Front e back | Next.js 16 (App Router, Route Handlers), React 19, TypeScript strict |
| Banco | Supabase: Postgres com RLS, funções `SECURITY DEFINER`, Realtime e Storage |
| Pagamentos | Efí Bank (PIX, mTLS com certificado `.p12`); Pagar.me (cartão) implementado e desligado |
| Validação | Zod em todas as entradas de API |
| Infra | Vercel (deploy + crons), Upstash Redis (rate limiting), Resend (e-mail), Sentry |
| Testes | Vitest (unidade) e teste em SQL para as funções de dinheiro |

## Decisões de engenharia

Mexer com dinheiro de terceiros é onde um bug custa caro. Estes são os problemas que o código trata de propósito:

### 1. Webhook duplicado não paga duas vezes (idempotência)
Provedores de pagamento **reenviam** o webhook quando não recebem resposta. Toda liquidação é condicionada ao estado atual (`UPDATE ... WHERE status = 'pending'`): a segunda chamada não encontra a linha pendente e não faz nada. Isso está testado em [`escrow.test.ts`](src/lib/payments/__tests__/escrow.test.ts).

### 2. Saldo sem condição de corrida (atomicidade)
Crédito, débito de saque e aprovação são **funções Postgres atômicas** ([`atomic_money_functions.sql`](supabase/migrations/atomic_money_functions.sql)) em vez de "ler saldo → somar no Node → gravar". Assim, duas operações simultâneas não sobrescrevem uma à outra (*lost update*) e não há crédito duplo. Essas funções só podem ser chamadas pelo `service_role`, nunca pelo navegador. Há um teste em SQL em [`supabase/tests`](supabase/tests/money_functions_test.sql).

### 3. Trocar de provedor sem mexer nas rotas (abstração de gateway)
As rotas falam com a interface `PaymentGateway` ([`gateway.ts`](src/lib/payments/gateway.ts)), nunca direto com a Efí. Foi assim que a integração de cartão (Pagar.me) entrou sem mudar nenhuma rota. Ela também **não confia no payload** do webhook: consulta o provedor para confirmar que a cobrança foi paga antes de liberar o escrow.

### 4. Endpoints sensíveis são *fail-closed*
Webhooks e crons exigem token, comparado em tempo constante (`timingSafeEqual`). Se a variável de ambiente estiver ausente no deploy, o endpoint **recusa tudo** em vez de ficar aberto ([`isAuthorizedToken`](src/lib/security.ts)).

### 5. Segurança em camadas
- RLS em todas as tabelas e nos buckets de arquivos (só os participantes do trabalho acessam o chat e as entregas; entregas usam URL assinada de 60 min).
- Três clientes Supabase separados (browser, servidor autenticado e admin), e o admin nunca chega ao cliente.
- Rate limiting por IP no `proxy.ts`, CPF/CNPJ validados por dígito verificador e o valor do trabalho imutável depois de criado.

## Estrutura do projeto

```
src/
├── app/
│   ├── api/                # 36 Route Handlers (jobs, payments, contracts, withdraw, admin…)
│   ├── dashboard/          # áreas da empresa, do profissional e do admin
│   └── (auth)/             # login, cadastro e recuperação de senha
├── lib/
│   ├── payments/           # PaymentGateway + Efí (PIX) + Pagar.me (cartão) + escrow
│   ├── security.ts         # comparação timing-safe, tokens fail-closed, CPF/CNPJ/PIX
│   ├── validation.ts       # schemas Zod das entradas da API
│   ├── fees.ts · treasury.ts
│   └── __tests__/          # testes Vitest
└── proxy.ts                # rate limiting (Upstash) e proteção de rotas
supabase/
├── migrations/             # 18 migrations: RLS, RPCs atômicas, contratos, tesouraria
└── tests/                  # teste SQL das funções de dinheiro
```

## Como rodar

**Pré-requisitos:** Node 22+ e um projeto no Supabase. Para testar pagamentos, também uma conta Efí em homologação (sandbox).

```bash
git clone https://github.com/Lkzam/Bico.git
cd Bico
npm install
cp .env.example .env.local   # preencha as variáveis
npm run dev                  # http://localhost:3000
```

**Banco:** rode os SQL no SQL Editor do Supabase na ordem descrita em [`supabase/MIGRATIONS.md`](supabase/MIGRATIONS.md) (`schema.sql` primeiro, depois as migrations).

## Testes

```bash
npm test          # Vitest: taxas, escrow/idempotência, tesouraria, validação, segurança
npx tsc --noEmit  # checagem de tipos
```

A CI no GitHub Actions roda typecheck e testes a cada push e pull request.

## Limitações conhecidas

- **Migrations aplicadas à mão** no SQL Editor (controladas em `MIGRATIONS.md`), sem o Supabase CLI. O próximo passo é migrar para `supabase db push` com arquivos numerados.
- **O webhook PIX (Efí) ainda confia no payload** depois de validar o token. O próximo passo é consultar a cobrança na Efí antes de liquidar, como o fluxo de cartão já faz.
- **Cartão desligado:** a integração com a Pagar.me está implementada, mas não está ativa em produção.
- **Sem testes end-to-end:** os testes cobrem a lógica de dinheiro e de validação, mas não os fluxos de tela.
- **Dívida de lint:** há usos de `any` nas integrações com os provedores, por isso o lint ainda não roda na CI.
- **A UI usa estilos inline** na maior parte das telas, o que dificulta reaproveitar componentes.

## Autor

**Luca** · [github.com/Lkzam](https://github.com/Lkzam)
