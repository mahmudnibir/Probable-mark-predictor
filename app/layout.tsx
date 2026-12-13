import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans, DM_Sans, IBM_Plex_Mono } from 'next/font/google';
import {
  getGithubUrl,
  getSiteUrl,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TITLE,
} from '@/lib/seo';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-sans',
  display: 'swap',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
  display: 'swap',
});

const siteUrl = getSiteUrl();
const githubUrl = getGithubUrl();

export const viewport: Viewport = {
  themeColor: '#047857',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'MarkPredict',
  },
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
      { url: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: '/apple-touch-icon.png',
  },
  keywords: [
    'exam mark predictor',
    'negative marking calculator',
    'MCQ score estimator',
    'option elimination probability',
    'target score planner',
    'Bangladesh university admission calculator',
    'Medical MBBS admission mark calculator',
    'DU admission negative marking',
    'GST admission mark calculator',
    'JU RUET CUET KUET BUP admission',
  ],
  authors: githubUrl ? [{ name: SITE_NAME, url: githubUrl }] : [{ name: SITE_NAME }],
  creator: SITE_NAME,
  alternates: {
    canonical: '/',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: '/',
    siteName: SITE_NAME,
    type: 'website',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
};

const structuredData = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: SITE_NAME,
  url: siteUrl.origin,
  applicationCategory: 'EducationalApplication',
  operatingSystem: 'All',
  inLanguage: ['en', 'bn'],
  isAccessibleForFree: true,
  description: SITE_DESCRIPTION,
  featureList: [
    'Expected MCQ score calculation with negative marking',
    'Option-elimination probability breakdown across 4 confidence tiers',
    'Reverse target score planner',
    '2026–2027 Bangladesh university admission exam presets',
  ],
  ...(githubUrl
    ? {
        sameAs: [githubUrl],
        codeRepository: githubUrl,
        author: {
          '@type': 'Person',
          url: githubUrl,
        },
      }
    : {}),
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${dmSans.variable} ${ibmPlexMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="min-h-screen bg-zinc-50 font-sans text-zinc-900 antialiased selection:bg-emerald-100 selection:text-emerald-900"
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
        {children}
      </body>
    </html>
  );
}
