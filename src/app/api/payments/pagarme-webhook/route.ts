import { createAdminClient } from '@/lib/supabase/admin'
import { isAuthorizedToken } from '@/lib/security'
import { parsePagarmeWebhook, getChargeStatus } from '@/lib/payments/pagarme'
import { settleConfirmedPayment } from '@/lib/payments/escrow'
import { notifyAdminAlert } from '@/lib/email'
import { NextResponse } from 'next/server'

// POST /api/payments/pagarme-webhook?token=XXX
// Confirma pagamentos de cartão que voltaram 'processing' (ou reprocessa).
// Protegido por token na URL (PAGARME_WEBHOOK_TOKEN), igual ao webhook Efí.
export async function POST(req: Request) {
  const { searchParams } = new URL(req.url)
  // Fail-closed: sem PAGARME_WEBHOOK_TOKEN configurado, o endpoint recusa tudo.
  if (!isAuthorizedToken(searchParams.get('token'), process.env.PAGARME_WEBHOOK_TOKEN)) {
    console.warn('[pagarme-webhook] token inválido ou PAGARME_WEBHOOK_TOKEN ausente')
    return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 })
  }

  try {
    const admin = createAdminClient()
    const event = parsePagarmeWebhook(await req.json())

    // Só nos interessa cobrança paga.
    if (!event || event.status !== 'paid') {
      return NextResponse.json({ ok: true })
    }

    // Casamos pelo nosso `code` (gravado como txid no registro de pagamento).
    const ref = event.chargeCode
    if (!ref) return NextResponse.json({ ok: true })

    const { data: payment } = await admin
      .from('payments').select('id, job_id, status').eq('txid', ref).maybeSingle()
    if (!payment) {
      console.warn(`[pagarme-webhook] code desconhecido: ${ref}`)
      return NextResponse.json({ ok: true })
    }
    if (payment.status !== 'pending') {
      return NextResponse.json({ ok: true }) // já processado
    }

    // ── Reconciliação ativa: NÃO confia no payload. Confirma na própria
    // Pagar.me que a cobrança está realmente paga antes de liquidar o escrow.
    // (Protege contra webhook forjado mesmo que vaze o token da URL.)
    if (event.chargeId) {
      const realStatus = await getChargeStatus(event.chargeId)
      if (realStatus !== 'paid') {
        console.warn(`[pagarme-webhook] status não confirmado (${realStatus}) p/ ref=${ref} — ignorando`)
        return NextResponse.json({ ok: true })
      }
    } else {
      console.warn(`[pagarme-webhook] sem chargeId p/ verificar ref=${ref} — ignorando`)
      return NextResponse.json({ ok: true })
    }

    const { data: job } = await admin
      .from('jobs').select('id, status').eq('id', payment.job_id).single()
    if (!job) return NextResponse.json({ ok: true })

    await settleConfirmedPayment({ paymentId: payment.id, jobId: job.id, jobStatus: job.status })
    console.log(`[pagarme-webhook] cartão confirmado (reconciliado). ref=${ref} job=${job.id}`)

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[pagarme-webhook] erro:', err)
    await notifyAdminAlert({
      event:   'webhook_card_error',
      message: 'O webhook de cartão (Pagar.me) lançou erro ao processar. Pagamentos por cartão podem não estar sendo confirmados.',
      context: { error: err instanceof Error ? err.message : String(err) },
    })
    return NextResponse.json({ ok: false })
  }
}

// Pagar.me pode fazer GET para validar o endpoint.
export async function GET() {
  return NextResponse.json({ ok: true })
}
