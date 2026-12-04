import localFont from 'next/font/local'
import type { Metadata, Viewport } from 'next'
import './globals.css'

const geist = localFont({ src: './fonts/geist-latin.woff2', weight: '100 900', variable: '--font-geist' })
const geistMono = localFont({ src: './fonts/geist-mono-latin.woff2', weight: '100 900', variable: '--font-geist-mono' })

export const metadata: Metadata = {
  title: 'RefundRule — Check your refund options',
  description: 'Find out if you can get your money back using the actual dispute rules of Visa and Mastercard.',
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#f3f0e8',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="bg-background">
      <body className={`${geist.variable} ${geistMono.variable} font-sans antialiased`}>
        {children}
      </body>
    </html>
  )
}
