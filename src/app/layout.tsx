import type { Metadata, Viewport } from "next";
import { DM_Sans, Inter } from "next/font/google";
import "./globals.css";

const dmSans = DM_Sans({
  variable: "--font-heading",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
});

const inter = Inter({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
});

const SITE_DESCRIPTION =
  "O Bico conecta empresas a profissionais para trabalhos pontuais. A empresa paga antes, o valor fica retido até a entrega ser aprovada e o saque cai direto no PIX.";

export const metadata: Metadata = {
  title: "Bico — Ganhe mais fazendo o que você sabe",
  description: SITE_DESCRIPTION,
  icons: {
    icon: '/logo.svg',
    shortcut: '/logo.svg',
    apple: '/logo.svg',
  },
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    siteName: 'Bico',
    title: 'Bico — Ganhe mais fazendo o que você sabe',
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Bico — Ganhe mais fazendo o que você sabe',
    description: SITE_DESCRIPTION,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // não trava o zoom (acessibilidade)
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className={`${dmSans.variable} ${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
