import { describe, it, expect } from 'vitest'
import { computeTreasury, type TreasuryRaw } from '../treasury'

const base: TreasuryRaw = {
  freelancerAvailable: 0,
  freelancerPending: 0,
  escrowHeld: 0,
  escrowPix: 0,
  escrowCard: 0,
  paidOut: 0,
  realizedFeeGross: 0,
  archivedGrossIn: 0,
  ownerWithdrawn: 0,
}

describe('computeTreasury — o que devo', () => {
  it('soma disponível + pendente como passivo', () => {
    const r = computeTreasury({ ...base, freelancerAvailable: 930, freelancerPending: 465 })
    expect(r.owedToFreelancers).toBe(1395)
  })
})

describe('computeTreasury — lucro seguro pra sacar', () => {
  it('só o lucro RETIDO é sacável (nunca compromete passivo/escrow)', () => {
    // 2 jobs de R$1000 concluídos → taxa bruta 2*170 = 340 de lucro
    const r = computeTreasury({
      ...base,
      realizedFeeGross: 340,
      freelancerAvailable: 1860, // 2*930 que devo aos freelancers
      escrowHeld: 1100,          // um outro job pago, ainda não aprovado
    })
    expect(r.realizedProfit).toBe(340)
    expect(r.safeToWithdraw).toBe(340) // só o lucro, apesar de ter 1100 em escrow
  })

  it('desconta o que o dono já sacou pra si', () => {
    const r = computeTreasury({ ...base, realizedFeeGross: 500, ownerWithdrawn: 200 })
    expect(r.profitRetained).toBe(300)
    expect(r.safeToWithdraw).toBe(300)
  })

  it('nunca fica negativo se o dono sacou mais que o lucro (não deveria, mas trava em 0)', () => {
    const r = computeTreasury({ ...base, realizedFeeGross: 100, ownerWithdrawn: 250 })
    expect(r.safeToWithdraw).toBe(0)
  })

  it('sem jobs concluídos, não há lucro pra sacar mesmo com escrow cheio', () => {
    const r = computeTreasury({ ...base, escrowHeld: 5000, freelancerAvailable: 0 })
    expect(r.safeToWithdraw).toBe(0)
  })
})

describe('computeTreasury — caixa e provedores', () => {
  it('caixa teórico = devo + escrow + lucro retido', () => {
    const r = computeTreasury({
      ...base,
      freelancerAvailable: 930,
      escrowHeld: 1100,
      realizedFeeGross: 170,
    })
    expect(r.ledgerCashHeld).toBe(2200) // 930 + 1100 + 170
  })

  it('separa escrow por provedor (Efí × Pagar.me)', () => {
    const r = computeTreasury({ ...base, escrowHeld: 1650, escrowPix: 1100, escrowCard: 550 })
    expect(r.escrowByProvider).toEqual({ pix: 1100, card: 550 })
    expect(r.cardPendingToSettle).toBe(0) // sem pendente de cartão ainda
  })

  it('pendente de cartão vira "a liquidar" (Fase B)', () => {
    const r = computeTreasury({ ...base, freelancerPending: 465 })
    expect(r.cardPendingToSettle).toBe(465)
  })
})
