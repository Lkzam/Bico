import { describe, it, expect } from 'vitest'
import { moneyAmountCoerced, uuid, rating } from '../validation'

describe('moneyAmountCoerced — dinheiro em reais (aceita number ou string)', () => {
  it('aceita number positivo', () => {
    const r = moneyAmountCoerced.safeParse(100)
    expect(r.success).toBe(true)
    if (r.success) expect(r.data).toBe(100)
  })

  it('aceita string numérica e normaliza para number', () => {
    const r = moneyAmountCoerced.safeParse('100.50')
    expect(r.success).toBe(true)
    if (r.success) expect(r.data).toBe(100.5)
  })

  it('rejeita zero', () => {
    expect(moneyAmountCoerced.safeParse(0).success).toBe(false)
    expect(moneyAmountCoerced.safeParse('0').success).toBe(false)
  })

  it('rejeita valores negativos', () => {
    expect(moneyAmountCoerced.safeParse(-1).success).toBe(false)
    expect(moneyAmountCoerced.safeParse('-50.25').success).toBe(false)
  })

  it('rejeita mais de 2 casas decimais', () => {
    expect(moneyAmountCoerced.safeParse(10.999).success).toBe(false)
    expect(moneyAmountCoerced.safeParse('1.234').success).toBe(false)
  })

  it('rejeita valores acima de 1.000.000', () => {
    expect(moneyAmountCoerced.safeParse(1_000_001).success).toBe(false)
    // exatamente no teto ainda é aceito
    expect(moneyAmountCoerced.safeParse(1_000_000).success).toBe(true)
  })
})

describe('uuid — identificador válido', () => {
  it('aceita um uuid válido', () => {
    expect(uuid.safeParse('123e4567-e89b-12d3-a456-426614174000').success).toBe(true)
  })

  it('rejeita string que não é uuid', () => {
    expect(uuid.safeParse('123').success).toBe(false)
  })
})

describe('rating — usado em reviews (1 a 5, inteiro)', () => {
  it('rejeita valores não numéricos', () => {
    expect(rating.safeParse('abc').success).toBe(false)
  })

  it('rejeita decimais', () => {
    expect(rating.safeParse(3.7).success).toBe(false)
  })

  it('rejeita fora do intervalo 1–5', () => {
    expect(rating.safeParse(0).success).toBe(false)
    expect(rating.safeParse(6).success).toBe(false)
  })

  it('aceita os limites 1 e 5', () => {
    expect(rating.safeParse(1).success).toBe(true)
    expect(rating.safeParse(5).success).toBe(true)
  })
})
