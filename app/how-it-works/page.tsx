import type { Metadata } from 'next';
import HowItWorksSection from '@/components/HowItWorksSection';

export const metadata: Metadata = {
  title: 'How It Works — Exam Mark Predictor',
  description:
    'Learn how option elimination and negative marking determine your expected exam score across confidence tiers.',
};

export default function HowItWorksPage() {
  return <HowItWorksSection />;
}
