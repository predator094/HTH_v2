import type { Metadata, Viewport } from 'next'
import { Fredoka, Nunito } from 'next/font/google'
import './globals.css'

const fredoka = Fredoka({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-display', display: 'swap' })
const nunito  = Nunito({ subsets: ['latin'], weight: ['400', '600', '700'], variable: '--font-body', display: 'swap' })

export const metadata: Metadata = {
  title: 'Myobu — hand-to-hand sharing',
  description: 'Myobu — hand-to-hand file and text sharing, no accounts, no fuss',
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#e7d9bd' },
    { media: '(prefers-color-scheme: dark)',  color: '#1d2036' },
  ],
}

// Runs before first paint so the saved time-of-day applies with no flash.
const themeInit = `try{var t=localStorage.getItem('myobu-theme');if(t!=='day'&&t!=='dusk'&&t!=='night')t='day';document.documentElement.dataset.theme=t}catch(e){}`

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="day" className={`${fredoka.variable} ${nunito.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body className="font-body antialiased">{children}</body>
    </html>
  )
}
