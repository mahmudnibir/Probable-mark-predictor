import type { Metadata } from 'next';
import HowItWorksSection from '@/components/HowItWorksSection';

const GUIDE_TITLE = 'How It Works – Exam Mark Predictor';
const GUIDE_DESCRIPTION =
  'See how option elimination and negative marking determine your expected exam score across confidence tiers.';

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
    siteName: 'Exam Mark Predictor',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: GUIDE_TITLE,
    description: GUIDE_DESCRIPTION,
  },
};

export default function HowItWorksPage() {
  return <HowItWorksSection />;
}
