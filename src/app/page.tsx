'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useState, useEffect, useRef, type ReactNode } from 'react'
import {
  ArrowRight, Menu, X, ChevronDown,
  Zap, ShieldCheck, Star, Banknote,
} from 'lucide-react'
import LiquidEther from '@/components/LiquidEther'
import './landing.css'

/* ──────────────────────────────────────────────────────────────────────────
   Conteúdo
   ────────────────────────────────────────────────────────────────────────── */

type Audience = 'freelancer' | 'company'

const STEPS: Record<Audience, { n: string; t: string; d: string }[]> = {
  freelancer: [
    { n: '01', t: 'Monte seu perfil', d: 'Cadastre suas habilidades como tags. É isso que faz o trabalho certo chegar até você.' },
    { n: '02', t: 'Receba o bico', d: 'Quando uma empresa publica algo compatível com suas tags, você é notificado na hora.' },
    { n: '03', t: 'Aceite e entregue', d: 'No modo rápido, o primeiro que aceita fica com o trabalho — sem fila e sem leilão de preço.' },
    { n: '04', t: 'Saque no PIX', d: 'Entrega aprovada, valor no seu saldo. Saque para sua chave PIX quando quiser.' },
  ],
  company: [
    { n: '01', t: 'Publique o bico', d: 'Descreva o trabalho, defina o valor e o prazo — em horas ou em dias.' },
    { n: '02', t: 'Escolha como contratar', d: 'Rápido (o primeiro que aceita), por propostas, ou contrato dividido em etapas.' },
    { n: '03', t: 'Pague em escrow', d: 'O PIX fica retido no app. O profissional começa sabendo que o dinheiro já existe.' },
    { n: '04', t: 'Aprove a entrega', d: 'Aprovou, o valor é liberado. Não aprovou, você contesta e o dinheiro continua retido.' },
  ],
}

const DIFERENCIAIS = [
  {
    Icon: Zap,
    t: 'Sob demanda, sem leilão',
    d: 'O trabalho chega como notificação para quem tem a habilidade. No modo rápido, o primeiro que aceita fica com ele — ninguém precisa baixar preço para competir.',
  },
  {
    Icon: ShieldCheck,
    t: 'O dinheiro entra antes do trabalho',
    d: 'A empresa paga no início e o valor fica retido em escrow. O profissional não trabalha no escuro, e a empresa só libera depois de aprovar a entrega.',
  },
  {
    Icon: Star,
    t: 'Reputação dos dois lados',
    d: 'Empresa avalia profissional e profissional avalia empresa, de 1 a 5 estrelas. A nota acompanha a conta e influencia o que cada lado recebe.',
  },
  {
    Icon: Banknote,
    t: 'Saque direto na sua chave PIX',
    d: 'Informe a chave e saque o saldo quando quiser. Sem abrir conta em banco nenhum e sem intermediário no meio do caminho.',
  },
]

const FAQ = [
  {
    q: 'Quanto custa usar o Bico?',
    a: 'Criar conta é grátis e não há mensalidade. A cobrança só acontece quando um trabalho é concluído: a empresa paga 10% acima do valor combinado e o profissional recebe 7% a menos. Em um bico de R$ 100, a empresa paga R$ 110 e o profissional fica com R$ 93. O saque em si não tem taxa.',
  },
  {
    q: 'Quando o dinheiro cai na minha conta?',
    a: 'Assim que a empresa aprova a entrega, o valor é creditado no seu saldo dentro do app. Se a empresa não responder em 5 horas, a aprovação acontece automaticamente. Com o saldo disponível, o saque vai para a sua chave PIX.',
  },
  {
    q: 'E se a entrega vier errada?',
    a: 'A empresa pode contestar em vez de aprovar. O valor permanece retido e o caso vai para análise antes de qualquer liberação — nenhum dos dois lados consegue sacar o dinheiro enquanto a disputa estiver aberta.',
  },
  {
    q: 'Preciso de CNPJ?',
    a: 'Não. Profissional precisa informar CPF para aceitar trabalhos, e empresa precisa de CPF ou CNPJ para publicar. É o que impede criação de contas em massa e mantém os dois lados identificáveis.',
  },
  {
    q: 'Que tipo de trabalho cabe aqui?',
    a: 'Trabalhos pontuais com entrega definida — design, desenvolvimento, planilhas, redação, edição, suporte. Pode ser remoto ou presencial: quem publica informa o tipo e, quando for presencial, o endereço.',
  },
]

/* ──────────────────────────────────────────────────────────────────────────
   Utilidades
   ────────────────────────────────────────────────────────────────────────── */

/** Revela no scroll. Só transform+opacity; o CSS neutraliza em reduced-motion. */
function Reveal({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const [shown, setShown] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (typeof IntersectionObserver === 'undefined') { setShown(true); return }

    // Nunca deixar conteúdo preso em opacity:0. Se já está visível ou se o
    // usuário já passou por ele (scroll rápido, âncora, restauração de
    // posição), mostra na hora em vez de esperar uma interseção que não vem.
    const rect = el.getBoundingClientRect()
    if (rect.top < window.innerHeight * 0.95) { setShown(true); return }

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting || entry.boundingClientRect.top < 0) {
          setShown(true); io.disconnect()
        }
      },
      { rootMargin: '0px 0px -12% 0px', threshold: 0.1 },
    )
    io.observe(el)

    // Rede de segurança: aconteça o que acontecer, o conteúdo aparece.
    const failsafe = window.setTimeout(() => setShown(true), 1500)

    return () => { io.disconnect(); window.clearTimeout(failsafe) }
  }, [])

  return (
    <div ref={ref} className="lp-reveal" data-shown={shown} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  )
}

/** WebGL do hero só onde faz sentido: sem reduced-motion e fora de telas pequenas. */
function useHeroFx() {
  const [on, setOn] = useState(false)
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setOn(!reduced && window.innerWidth >= 768)
  }, [])
  return on
}

/* ──────────────────────────────────────────────────────────────────────────
   Página
   ────────────────────────────────────────────────────────────────────────── */

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [audience, setAudience] = useState<Audience>('freelancer')
  const [openFaq, setOpenFaq] = useState<number | null>(0)
  const heroFx = useHeroFx()

  return (
    <div className="lp">

      {/* ── NAV ──────────────────────────────────────────────────────────── */}
      <header className="lp-nav">
        <div className="lp-nav-inner">
          <Link href="/" className="lp-wordmark">Bico</Link>

          <nav className="lp-nav-links">
            <a href="#como-funciona" className="lp-link">Como funciona</a>
            <a href="#taxas" className="lp-link">Taxas</a>
            <a href="#duvidas" className="lp-link">Dúvidas</a>
          </nav>

          <div className="lp-nav-cta">
            <Link href="/login" className="lp-link">Entrar</Link>
            <Link href="/register" className="lp-btn lp-btn--primary">Criar conta</Link>
          </div>

          <button
            className="lp-burger"
            onClick={() => setMenuOpen(o => !o)}
            aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>

        {menuOpen && (
          <div className="lp-mobile-menu">
            <a href="#como-funciona" className="lp-link" onClick={() => setMenuOpen(false)}>Como funciona</a>
            <a href="#taxas" className="lp-link" onClick={() => setMenuOpen(false)}>Taxas</a>
            <a href="#duvidas" className="lp-link" onClick={() => setMenuOpen(false)}>Dúvidas</a>
            <Link href="/login" className="lp-btn lp-btn--quiet" onClick={() => setMenuOpen(false)}>Entrar</Link>
            <Link href="/register" className="lp-btn lp-btn--primary" onClick={() => setMenuOpen(false)}>Criar conta</Link>
          </div>
        )}
      </header>

      {/* ── HERO ─────────────────────────────────────────────────────────── */}
      <section className="lp-hero">
        {heroFx && (
          <div className="lp-hero-fx" aria-hidden="true">
            <LiquidEther
              colors={['#d94e18', '#c04010', '#d4783a']}
              mouseForce={20}
              cursorSize={100}
              isViscous
              viscous={30}
              autoDemo
              autoSpeed={0.5}
              autoIntensity={2.2}
            />
          </div>
        )}
        <div className="lp-hero-veil" aria-hidden="true" />

        <div className="lp-hero-inner">
          <div>
            <p className="lp-live lp-enter lp-enter-1">
              <span className="lp-live-dot" aria-hidden="true" />
              Trabalhos em tempo real
            </p>

            <h1 className="lp-h1 lp-enter lp-enter-2">
              Ganhe mais<br /><em>fazendo o que você sabe</em>
            </h1>

            <p className="lp-hero-sub lp-enter lp-enter-3">
              O Bico conecta empresas a profissionais para trabalhos pontuais.
              A empresa paga antes, o valor fica retido até a entrega ser aprovada
              e o saque cai direto na sua chave PIX.
            </p>

            <div className="lp-hero-ctas lp-enter lp-enter-4">
              <Link href="/register?role=freelancer" className="lp-btn lp-btn--primary lp-btn--lg">
                Quero fazer bicos <ArrowRight size={15} />
              </Link>
              <Link href="/register?role=company" className="lp-btn lp-btn--ghost lp-btn--lg">
                Quero contratar
              </Link>
            </div>

            <p className="lp-hero-trust lp-enter lp-enter-4">
              <span>Conta grátis</span>
              <span aria-hidden="true">·</span>
              <span>Pagamento retido até a entrega</span>
              <span aria-hidden="true">·</span>
              <span>Saque via PIX</span>
            </p>
          </div>

          <div className="lp-hero-mark" aria-hidden="true">
            <Image
              src="/logo.svg"
              alt=""
              width={300}
              height={170}
              priority
              style={{ objectFit: 'contain', filter: 'drop-shadow(0 0 48px rgba(217,78,24,0.3))' }}
            />
          </div>
        </div>
      </section>

      {/* ── COMO FUNCIONA (um bloco só, servindo os dois públicos) ───────── */}
      <section className="lp-section" id="como-funciona">
        <div className="lp-shell">
          <Reveal>
            <p className="lp-eyebrow">Como funciona</p>
            <h2 className="lp-h2">Do anúncio ao PIX, sem intermediário</h2>
            <p className="lp-lead" style={{ marginBottom: 'var(--sp-7)' }}>
              O mesmo fluxo, visto dos dois lados. Escolha o seu.
            </p>
          </Reveal>

          <Reveal delay={60}>
            <div className="lp-switch" role="tablist" aria-label="Escolha seu perfil">
              <button
                role="tab"
                aria-selected={audience === 'freelancer'}
                data-on={audience === 'freelancer'}
                onClick={() => setAudience('freelancer')}
              >
                Sou profissional
              </button>
              <button
                role="tab"
                aria-selected={audience === 'company'}
                data-on={audience === 'company'}
                onClick={() => setAudience('company')}
              >
                Sou empresa
              </button>
            </div>

            <div className="lp-steps lp-steps-swap" key={audience}>
              {STEPS[audience].map(s => (
                <div className="lp-step" key={s.n}>
                  <span className="lp-step-n">{s.n}</span>
                  <p className="lp-step-t">{s.t}</p>
                  <p className="lp-step-d">{s.d}</p>
                </div>
              ))}
            </div>

            <div style={{ marginTop: 'var(--sp-6)' }}>
              <Link
                href={`/register?role=${audience}`}
                className="lp-btn lp-btn--quiet"
              >
                {audience === 'freelancer' ? 'Criar conta de profissional' : 'Criar conta de empresa'}
                <ArrowRight size={15} />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── TAXAS ────────────────────────────────────────────────────────── */}
      <section className="lp-section lp-section--air" id="taxas">
        <div className="lp-shell">
          <div className="lp-fee-grid">
            <Reveal>
              <div>
                <p className="lp-eyebrow">Taxas</p>
                <h2 className="lp-h2">Você só paga quando o trabalho acontece</h2>
                <p className="lp-lead">
                  Não existe mensalidade nem taxa para criar conta ou publicar. A cobrança
                  só entra quando um bico é concluído — se nada for entregue, ninguém paga nada.
                </p>
                <p className="lp-fee-note">
                  O saque não tem taxa adicional: o saldo que você vê é o valor que cai no PIX.
                </p>
              </div>
            </Reveal>

            <Reveal delay={80}>
              <div className="lp-fee-figure">
                <p className="lp-eyebrow" style={{ marginBottom: 'var(--sp-2)' }}>
                  Exemplo · bico de R$ 100
                </p>
                <div className="lp-fee-row">
                  <span className="lp-fee-label">A empresa paga</span>
                  <span className="lp-fee-value lp-num">R$ 110,00</span>
                </div>
                <div className="lp-fee-row">
                  <span className="lp-fee-label">O profissional recebe</span>
                  <span className="lp-fee-value lp-num" data-tone="ember">R$ 93,00</span>
                </div>
                <div className="lp-fee-row">
                  <span className="lp-fee-label">Fica com o Bico</span>
                  <span className="lp-fee-value lp-num">R$ 17,00</span>
                </div>
                <p className="lp-fee-note">
                  São 10% somados ao valor para a empresa e 7% descontados do valor
                  para o profissional, cobrados uma única vez, na conclusão.
                </p>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ── DIFERENCIAIS ─────────────────────────────────────────────────── */}
      <section className="lp-section">
        <div className="lp-shell">
          <Reveal>
            <p className="lp-eyebrow">Por que o Bico</p>
            <h2 className="lp-h2" style={{ marginBottom: 'var(--sp-7)' }}>
              Feito para trabalho curto e dinheiro certo
            </h2>
          </Reveal>

          <div className="lp-rows">
            {DIFERENCIAIS.map(({ Icon, t, d }, i) => (
              <Reveal key={t} delay={i * 60}>
                <div className="lp-row">
                  <span className="lp-row-icon" aria-hidden="true"><Icon size={18} /></span>
                  <div>
                    <h3 className="lp-row-t">{t}</h3>
                    <p className="lp-row-d">{d}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── FAQ ──────────────────────────────────────────────────────────── */}
      <section className="lp-section" id="duvidas">
        <div className="lp-shell">
          <Reveal>
            <p className="lp-eyebrow">Dúvidas</p>
            <h2 className="lp-h2" style={{ marginBottom: 'var(--sp-7)' }}>
              O que todo mundo pergunta antes de começar
            </h2>
          </Reveal>

          <Reveal delay={60}>
            <div className="lp-faq">
              {FAQ.map((item, i) => {
                const open = openFaq === i
                return (
                  <div className="lp-faq-item" key={item.q}>
                    <button
                      className="lp-faq-q"
                      aria-expanded={open}
                      aria-controls={`faq-a-${i}`}
                      onClick={() => setOpenFaq(open ? null : i)}
                    >
                      {item.q}
                      <ChevronDown className="lp-faq-chev" size={17} aria-hidden="true" />
                    </button>
                    {open && (
                      <div className="lp-faq-a" id={`faq-a-${i}`}>
                        <p>{item.a}</p>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── CTA FINAL ────────────────────────────────────────────────────── */}
      <section className="lp-section lp-section--air lp-final">
        <div className="lp-shell">
          <Reveal>
            <p className="lp-eyebrow">Comece agora</p>
            <h2 className="lp-h2">Pronto para o seu primeiro bico?</h2>
            <p className="lp-lead" style={{ marginBottom: 'var(--sp-7)' }}>
              A conta sai em menos de um minuto e não custa nada.
              Só ganhamos quando você ganha.
            </p>
            <div className="lp-hero-ctas" style={{ justifyContent: 'center' }}>
              <Link href="/register?role=freelancer" className="lp-btn lp-btn--primary lp-btn--lg">
                Quero fazer bicos <ArrowRight size={15} />
              </Link>
              <Link href="/register?role=company" className="lp-btn lp-btn--ghost lp-btn--lg">
                Quero contratar
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── FOOTER ───────────────────────────────────────────────────────── */}
      <footer className="lp-footer">
        <div className="lp-footer-inner">
          <span className="lp-wordmark">Bico</span>
          <nav className="lp-footer-links">
            <Link href="/termos" className="lp-link">Termos de Serviço</Link>
            <Link href="/privacidade" className="lp-link">Privacidade</Link>
            <Link href="/login" className="lp-link">Entrar</Link>
            <Link href="/register" className="lp-link">Criar conta</Link>
          </nav>
          <p style={{ fontSize: 'var(--fs-xs)', color: 'var(--ink-3)', margin: 0 }}>
            © {new Date().getFullYear()} Nova Iris
          </p>
        </div>
      </footer>

    </div>
  )
}
