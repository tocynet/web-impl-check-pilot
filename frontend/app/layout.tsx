import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'TestPilot - Webテスト自動化補助ツール',
  description: '自然言語でWebテスト自動化を操作するブラウザ補助ツール',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ja">
      <body className="antialiased">{children}</body>
    </html>
  )
}
