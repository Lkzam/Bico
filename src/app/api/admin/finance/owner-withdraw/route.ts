import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { isAdminUserId } from '@/lib/admin'
import { getTreasuryReport } from '@/lib/treasury'
import { parseBody, moneyAmountCoerced } from '@/lib/validation'
import { z } from 'zod'
import { NextResponse } from 'next/server'

// POST /api/admin/finance/owner-withdraw
// Registra que o DONO tirou lucro do caixa pra si (o "salário"). A transferência
// real (Efí → conta pessoal) é feita por você no painel da Efí; aqui só anotamos
// para o "disponível para sacar" descontar corretamente.
// Trava: nunca deixa registrar mais que o lucro seguro disponível.
const schema = z.object({
  amount: moneyAmountCoerced,
  note: z.string().trim().max(280).optional(),
})

export async function POST(req: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })
  if (!isAdminUserId(user.id)) return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 })

  const { data: input, error: badInput } = await parseBody(req, schema)
  if (badInput) return badInput

  const report = await getTreasuryReport()
  if (input.amount > report.safeToWithdraw) {
    return NextResponse.json(
      { error: `Acima do disponível com segurança (R$ ${report.safeToWithdraw.toFixed(2)}). Sacar mais comprometeria saldos de freelancers.` },
      { status: 400 },
    )
  }

  const admin = createAdminClient()
  const { error } = await admin
    .from('owner_withdrawals')
    .insert({ amount: input.amount, note: input.note ?? null })

  if (error) {
    console.error('[owner-withdraw] insert error:', error)
    return NextResponse.json({ error: 'Erro ao registrar saque.' }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}
