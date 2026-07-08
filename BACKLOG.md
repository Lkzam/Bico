# 📋 Backlog do Agente — Bico / FreelaBR

Este arquivo é a "lista de tarefas na mesa" do agente autônomo.
A cada execução agendada, o agente:
1. Lê a seção **A Fazer** de cima pra baixo.
2. Pega a **primeira** tarefa não bloqueada.
3. Implementa, testa e commita.
4. Move a tarefa para **Concluído** com data e link do commit.
5. Se acabar o tempo/limite no meio, deixa anotado em **Em andamento** o que já fez.

## Regras para o agente
- Trabalhe SEMPRE numa branch `agent/<slug-da-tarefa>` e abra PR — nunca faça push direto na `master`.
- Se uma tarefa estiver ambígua, NÃO invente: mova para **Precisa de decisão** e explique a dúvida.
- Rode os testes/linter antes de commitar. Se quebrar, conserte antes de seguir.
- Um commit por passo lógico, mensagens claras em português.
- Nunca mexa em segredos, `.env`, chaves da Efí/Pagar.me ou dados de produção.

---

## 🟢 A Fazer
<!-- Adicione tarefas aqui, uma por bloco. Formato: -->

### [ ] Remover seção obsoleta "Migração Pendente" do CLAUDE.md
**Objetivo:** O `CLAUDE.md` tem uma seção "## Migração Pendente ⚠️" que já foi aplicada no banco (registrada como aplicada em `supabase/MIGRATIONS.md`). Remover para não confundir.
**Critério de pronto:**
- A seção "## Migração Pendente ⚠️" é removida de `freela-app/CLAUDE.md`.
- Nada mais é alterado no arquivo.
**Contexto/arquivos:** `freela-app/CLAUDE.md`, conferir `supabase/MIGRATIONS.md` para confirmar que já está aplicada.
**Prioridade:** baixa

---

## 🟡 Em andamento
<!-- O agente escreve aqui o que está no meio quando o limite/tempo acaba. -->

---

## 🔴 Precisa de decisão (bloqueadas)
<!-- Tarefas que o agente parou porque precisam de você decidir algo. -->

---

## ✅ Concluído
<!-- O agente move as tarefas prontas pra cá, com data e link do PR/commit. -->

### [x] Cobrir o helper de validação com testes — 2026-07-02
Testes unitários para `src/lib/validation.ts` (novo `src/lib/__tests__/validation.test.ts`):
`moneyAmountCoerced` (aceita `100` e `"100.50"`; rejeita `0`, negativos, >2 casas, acima de 1.000.000; teto 1.000.000 aceito)
e `uuid` (aceita uuid válido; rejeita `"123"`). `npm test` → 48 testes verdes; lint do arquivo novo limpo.
PR: https://github.com/Lkzam/Bico/pull/3

### [x] Aplicar validação zod em cancel e edit de jobs — 2026-07-01
Rotas `cancel` e `edit` de jobs agora validam entrada com `parseBody` + zod
(reason opcional máx 2000; title/description/deadline_hours/work_type/address;
`value` continua imutável). `npm test` passa (40 testes); sem novos erros de lint.
PR: https://github.com/Lkzam/Bico/pull/2

### [x] Forçar `rating` a ser inteiro de 1 a 5 em avaliações — 2026-07-01
Validação de `rating` com zod (inteiro 1–5) em `reviews/submit`, via schema
reutilizável em `validation.ts`. Branch `agent/rating-int-validation`.
PR: https://github.com/Lkzam/Bico/pull/1
