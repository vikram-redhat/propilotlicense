import type { Metadata } from 'next'
import { Outfit } from 'next/font/google'
import Script from 'next/script'
import { Analytics } from '@vercel/analytics/next'
import { SpeedInsights } from '@vercel/speed-insights/next'
import GoogleAnalytics from '@/components/GoogleAnalytics'
import LandingCapture from '@/components/LandingCapture'
import { ThemeProvider } from '@/components/ThemeProvider'
import { OrganizationSchema } from '@/components/schema/OrganizationSchema'
import RegionPrompt from '@/components/RegionPrompt'
import { PAYMENT_PROVIDER } from '@/lib/payments'
import './globals.css'

const outfit = Outfit({ subsets: ['latin'], variable: '--font-outfit', display: 'swap' })

export const metadata: Metadata = {
  title: { default: 'ProPilotLicence — DGCA CPL & ATPL Theory Exam Prep', template: '%s' },
  description: 'DGCA CPL and ATPL practice questions with explanations and source citations, from a team that includes airline captains.',
  metadataBase: new URL('https://www.propilotlicence.com'),
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={outfit.variable}>
      {/* Apply saved palette before first paint to avoid flash */}
      <head>
        <script dangerouslySetInnerHTML={{ __html: `(function(){var p=localStorage.getItem('palette');if(p==='B')document.documentElement.dataset.palette='B'})()` }} />
      </head>
      <body className="min-h-screen antialiased" style={{ fontFamily: 'system-ui,-apple-system,sans-serif' }}>
        <OrganizationSchema />
        <RegionPrompt />
        <ThemeProvider>
          {children}
        </ThemeProvider>
        {PAYMENT_PROVIDER === 'razorpay' && (
          <Script
            src="https://checkout.razorpay.com/v1/checkout.js"
            strategy="lazyOnload"
          />
        )}
        <Analytics />
        <SpeedInsights />
        <GoogleAnalytics />
        <LandingCapture />
      </body>
    </html>
  )
}
