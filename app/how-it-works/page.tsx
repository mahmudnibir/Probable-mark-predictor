import type { Metadata } from 'next';
import HowItWorksSection from '@/components/HowItWorksSection';
import { getSiteUrl, SITE_NAME } from '@/lib/seo';

const GUIDE_TITLE = 'How It Works – Exam Mark Predictor';
const GUIDE_DESCRIPTION =
  'See how option elimination and negative marking determine your expected exam score across confidence tiers, plus 2026–2027 admission preset rules.';

export const metadata: Metadata = {
  title: GUIDE_TITLE,
  description: GUIDE_DESCRIPTION,
  alternates: {
    canonical: '/how-it-works',
  },
  openGraph: {
    title: GUIDE_TITLE,
    description: GUIDE_DESCRIPTION,
    url: '/how-it-works',
    siteName: SITE_NAME,
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: GUIDE_TITLE,
    description: GUIDE_DESCRIPTION,
  },
};

const guideStructuredData = {
  '@context': 'https://schema.org',
  '@type': 'HowTo',
  name: 'How to estimate your MCQ exam score with negative marking',
  description: GUIDE_DESCRIPTION,
  url: `${getSiteUrl().origin}/how-it-works`,
  step: [
    {
      '@type': 'HowToStep',
      position: 1,
      name: 'Load a preset or custom marking scheme',
      text: 'Pick a 2026–2027 admission preset or configure total questions, marks per question, and negative penalty.',
    },
    {
      '@type': 'HowToStep',
      position: 2,
      name: 'Group attempted questions by confidence',
      text: 'Sort attempted questions into certain, 2 options eliminated, 1 option eliminated, or blind guesses.',
    },
    {
      '@type': 'HowToStep',
      position: 3,
      name: 'Compare expected marks against skipping',
      text: 'Compute E = (M - (R - 1) * W) / R for each tier. Skip when expected value is negative.',
    },
  ],
};

export default function HowItWorksPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(guideStructuredData) }}
      />
      <HowItWorksSection />
    </>
  );
}
