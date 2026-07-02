import { createAdminClient } from './supabase/admin'

// Taxa total da plataforma sobre o valor do job (10% empresa + 7% freelancer).
export const PLATFORM_FEE_RATE = 0.17

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100

// Somas cruas vindas do banco (RPC admin_treasury_totals).
export interface TreasuryRaw {
  freelancerAvailable: number   // Σ account_private.balance (sacável)
  freelancerPending: number     // Σ account_private.pending_balance (cartão a liquidar)
  escrowHeld: number            // Σ payments.total_value (paid_pending_approval + disputed)
  escrowPix: number             // idem, method = pix
  escrowCard: number            // idem, method = card
  paidOut: number               // Σ withdrawals.amount (completed)
  realizedFeeGross: number      // Σ job_archives.value * 0.17 (lucro bruto realizado)
  archivedGrossIn: number       // Σ job_archives.value * 1.10 (entrada bruta de jobs concluídos)
  ownerWithdrawn: number        // Σ owner_withdrawals.amount (o que você já tirou pra si)
}

export interface TreasuryReport {
  // Passivo — o que você DEVE aos freelancers
  freelancerAvailable: number
  freelancerPending: number
  owedToFreelancers: number     // available + pending

  // Contingente — pode ser reembolsado, não é lucro
  escrowHeld: number
  escrowByProvider: { pix: number; card: number }

  // Histórico
  paidOutToFreelancers: number  // já saiu para freelancers
  grossInflow: number           // entrada bruta acumulada (escrow atual + jobs concluídos)

  // Lucro
  realizedProfit: number        // taxa bruta de jobs concluídos
  ownerWithdrawn: number        // já tirado por você
  profitRetained: number        // realized − ownerWithdrawn (ainda no caixa)

  // Liquidez
  ledgerCashHeld: number        // caixa teórico ainda na casa (≈ saldo Efí esperado)
  safeToWithdraw: number        // 💰 o que você pode sacar com segurança pra si

  // Fase B (cartão) — 0 enquanto Pagar.me dormente
  cardPendingToSettle: number
}

// Matemática pura da tesouraria — testável, sem I/O.
// Regra do "seguro pra sacar" (decisão do dono): conservador — só o LUCRO RETIDO
// é seu; tudo que você deve (disponível + pendente) e o escrow ficam reservados.
export function computeTreasury(r: TreasuryRaw): TreasuryReport {
  const freelancerAvailable = round2(r.freelancerAvailable)
  const freelancerPending   = round2(r.freelancerPending)
  const owedToFreelancers   = round2(freelancerAvailable + freelancerPending)
  const escrowHeld          = round2(r.escrowHeld)
  const realizedProfit      = round2(r.realizedFeeGross)
  const ownerWithdrawn      = round2(r.ownerWithdrawn)
  const profitRetained      = round2(realizedProfit - ownerWithdrawn)

  // Caixa teórico ainda retido = o que você deve + escrow + seu lucro não sacado.
  const ledgerCashHeld = round2(owedToFreelancers + escrowHeld + profitRetained)

  // Seguro pra sacar = lucro retido (nunca compromete passivo nem escrow).
  const safeToWithdraw = round2(Math.max(0, profitRetained))

  return {
    freelancerAvailable,
    freelancerPending,
    owedToFreelancers,
    escrowHeld,
    escrowByProvider: { pix: round2(r.escrowPix), card: round2(r.escrowCard) },
    paidOutToFreelancers: round2(r.paidOut),
    grossInflow: round2(escrowHeld + r.archivedGrossIn),
    realizedProfit,
    ownerWithdrawn,
    profitRetained,
    ledgerCashHeld,
    safeToWithdraw,
    cardPendingToSettle: freelancerPending, // Fase B: dinheiro de cartão a liquidar
  }
}

// Busca os agregados no banco e devolve o relatório calculado.
export async function getTreasuryReport(): Promise<TreasuryReport> {
  const admin = createAdminClient()
  const { data, error } = await admin.rpc('admin_treasury_totals')
  if (error) throw new Error(`treasury: ${error.message}`)

  const d = (data ?? {}) as Record<string, number>
  return computeTreasury({
    freelancerAvailable: Number(d.freelancer_available ?? 0),
    freelancerPending:   Number(d.freelancer_pending ?? 0),
    escrowHeld:          Number(d.escrow_held ?? 0),
    escrowPix:           Number(d.escrow_pix ?? 0),
    escrowCard:          Number(d.escrow_card ?? 0),
    paidOut:             Number(d.paid_out ?? 0),
    realizedFeeGross:    Number(d.realized_fee_gross ?? 0),
    archivedGrossIn:     Number(d.archived_gross_in ?? 0),
    ownerWithdrawn:      Number(d.owner_withdrawn ?? 0),
  })
}
