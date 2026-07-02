'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast, Toaster } from 'sonner'

export function OwnerWithdrawForm({ safeToWithdraw }: { safeToWithdraw: number }) {
  const router = useRouter()
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const res = await fetch('/api/admin/finance/owner-withdraw', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount, note }),
    })
    const json = await res.json().catch(() => ({}))
    setLoading(false)
    if (!res.ok) { toast.error(json.error ?? 'Erro ao registrar.'); return }
    toast.success('Saque de lucro registrado.')
    setAmount(''); setNote('')
    router.refresh()
  }

  const inputStyle = {
    width: '100%', padding: '12px 14px', background: 'rgba(255,255,255,0.04)',
    border: '1px solid rgba(255,255,255,0.1)', color: '#fff', fontSize: 14,
    outline: 'none', fontFamily: 'inherit',
  } as const

  return (
    <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <Toaster position="top-right" richColors />
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <input
          type="number" step="0.01" min="0" placeholder="Valor (R$)"
          value={amount} onChange={e => setAmount(e.target.value)} required
          style={{ ...inputStyle, maxWidth: 160 }}
        />
        <input
          type="text" placeholder="Nota (opcional, ex: salário jul/2026)"
          value={note} onChange={e => setNote(e.target.value)}
          style={{ ...inputStyle, flex: 1, minWidth: 180 }}
        />
        <button
          type="submit" disabled={loading || safeToWithdraw <= 0}
          style={{
            padding: '12px 22px',
            background: loading || safeToWithdraw <= 0 ? 'rgba(34,197,94,0.35)' : '#22c55e',
            color: '#06210f', border: 'none',
            cursor: loading || safeToWithdraw <= 0 ? 'not-allowed' : 'pointer',
            fontSize: '0.65rem', fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase',
            fontFamily: 'inherit', whiteSpace: 'nowrap',
          }}
        >
          {loading ? 'Registrando...' : 'Registrar saque'}
        </button>
      </div>
      <p style={{ fontSize: 11, color: 'rgba(185,190,200,0.4)', margin: 0 }}>
        Isto apenas <strong>registra</strong> o que você tirou pra si (a transferência real você faz no painel da Efí). Máximo seguro agora: R$ {safeToWithdraw.toFixed(2).replace('.', ',')}.
      </p>
    </form>
  )
}
