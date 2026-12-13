import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, DM_Sans, IBM_Plex_Mono } from 'next/font/google';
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

export const metadata: Metadata = {
  title: 'Exam Mark Predictor',
  description:
    'Estimate your expected exam score, skipped questions, and success rate using negative marking and option-elimination probability rules.',
  openGraph: {
    title: 'Exam Mark Predictor',
    description:
      'Estimate your expected exam score, skipped questions, and success rate using negative marking and option-elimination probability rules.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Exam Mark Predictor',
    description:
      'Estimate your expected exam score, skipped questions, and success rate using negative marking and option-elimination probability rules.',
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
        {children}
      </body>
    </html>
  );
}
