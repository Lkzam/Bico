import { createClient } from '@/lib/supabase/server'
import { isAdminUserId } from '@/lib/admin'
import { getTreasuryReport } from '@/lib/treasury'
import { formatCurrency } from '@/lib/utils'
import { redirect } from 'next/navigation'
import { Wallet, Users, Lock, TrendingUp, ArrowDownCircle, Banknote } from 'lucide-react'
import { OwnerWithdrawForm } from './OwnerWithdrawForm'

export const dynamic = 'force-dynamic'

export default async function AdminFinancePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')
  if (!isAdminUserId(user.id)) redirect('/dashboard')

  const r = await getTreasuryReport()

  const card = (opts: { icon: any; label: string; value: string; color: string; sub?: string }) => (
    <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', padding: '20px 22px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <opts.icon size={14} style={{ color: opts.color }} />
        <span style={{ fontSize: '0.58rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'rgba(185,190,200,0.5)' }}>
          {opts.label}
        </span>
      </div>
      <p style={{ fontSize: 26, fontWeight: 800, color: '#fff', margin: 0, fontFamily: 'var(--font-heading)', letterSpacing: '-0.02em' }}>
        {opts.value}
      </p>
      {opts.sub && <p style={{ fontSize: 11, color: 'rgba(185,190,200,0.4)', margin: '6px 0 0' }}>{opts.sub}</p>}
    </div>
  )

  return (
    <div style={{ color: '#fff' }}>
      {/* Header */}
      <div style={{ marginBottom: 32 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#22c55e', boxShadow: '0 0 6px rgba(34,197,94,0.9)' }} />
          <span style={{ fontSize: '0.6rem', fontWeight: 700, letterSpacing: '0.18em', textTransform: 'uppercase', color: '#22c55e' }}>
            Admin · Tesouraria
          </span>
        </div>
        <h1 style={{ fontFamily: 'var(--font-body)', fontSize: 'clamp(1.8rem, 3vw, 2.5rem)', fontWeight: 900, letterSpacing: '-0.03em', margin: 0 }}>
          Financeiro
        </h1>
        <p style={{ fontSize: 13, color: 'rgba(185,190,200,0.55)', marginTop: 8 }}>
          Relatório em tempo real: o que entrou, o que devo, e quanto posso sacar com segurança.
        </p>
      </div>

      {/* Destaque: quanto posso sacar */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(34,197,94,0.12), rgba(34,197,94,0.03))',
        border: '1px solid rgba(34,197,94,0.35)', padding: '28px 26px', marginBottom: 24,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <Wallet size={16} style={{ color: '#22c55e' }} />
          <span style={{ fontSize: '0.62rem', fontWeight: 800, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#22c55e' }}>
            Disponível para você sacar com segurança
          </span>
        </div>
        <p style={{ fontSize: 40, fontWeight: 900, color: '#fff', margin: '0 0 6px', fontFamily: 'var(--font-heading)', letterSpacing: '-0.03em' }}>
          {formatCurrency(r.safeToWithdraw)}
        </p>
        <p style={{ fontSize: 12, color: 'rgba(185,190,200,0.5)', margin: '0 0 20px' }}>
          É o seu lucro retido. Sacar isto NÃO compromete o que você deve aos freelancers ({formatCurrency(r.owedToFreelancers)}) nem o escrow ({formatCurrency(r.escrowHeld)}).
        </p>
        <OwnerWithdrawForm safeToWithdraw={r.safeToWithdraw} />
      </div>

      {/* Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14, marginBottom: 24 }}>
        {card({ icon: Users, label: 'Devo aos freelancers', value: formatCurrency(r.owedToFreelancers), color: '#f59e0b', sub: `Disponível ${formatCurrency(r.freelancerAvailable)} · Pendente ${formatCurrency(r.freelancerPending)}` })}
        {card({ icon: Lock, label: 'Em escrow (contingente)', value: formatCurrency(r.escrowHeld), color: '#a78bfa', sub: 'Pago pela empresa, ainda não aprovado' })}
        {card({ icon: TrendingUp, label: 'Lucro realizado', value: formatCurrency(r.realizedProfit), color: '#22c55e', sub: `Bruto (antes de custos de provedor)` })}
        {card({ icon: ArrowDownCircle, label: 'Já saquei pra mim', value: formatCurrency(r.ownerWithdrawn), color: '#3b82f6' })}
        {card({ icon: Banknote, label: 'Já pago a freelancers', value: formatCurrency(r.paidOutToFreelancers), color: '#C18F6B' })}
        {card({ icon: Wallet, label: 'Caixa teórico na casa', value: formatCurrency(r.ledgerCashHeld), color: '#94a3b8', sub: 'Devo + escrow + lucro retido' })}
      </div>

      {/* Entrada por provedor */}
      <div style={{ border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.02)', padding: '20px 22px', marginBottom: 20 }}>
        <p style={{ fontSize: '0.62rem', fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'rgba(185,190,200,0.5)', margin: '0 0 14px' }}>
          Escrow por provedor
        </p>
        <div style={{ display: 'flex', gap: 28, flexWrap: 'wrap' }}>
          <div>
            <span style={{ fontSize: 12, color: 'rgba(185,190,200,0.5)' }}>Efí (PIX)</span>
            <p style={{ fontSize: 20, fontWeight: 700, color: '#fff', margin: '2px 0 0' }}>{formatCurrency(r.escrowByProvider.pix)}</p>
          </div>
          <div>
            <span style={{ fontSize: 12, color: 'rgba(185,190,200,0.5)' }}>Pagar.me (cartão) — a transferir p/ Efí</span>
            <p style={{ fontSize: 20, fontWeight: 700, color: '#fff', margin: '2px 0 0' }}>{formatCurrency(r.cardPendingToSettle)}</p>
          </div>
        </div>
      </div>

      <p style={{ fontSize: 11, color: 'rgba(185,190,200,0.35)', lineHeight: 1.6 }}>
        Nota: os números vêm do ledger interno. O cruzamento com o <strong>saldo real da conta Efí</strong> (via API) e o hold de cartão (Pagar.me) são as próximas etapas no backlog. Enquanto o cartão está desativado, "a transferir p/ Efí" fica em zero.
      </p>
    </div>
  )
}
