import { CurtainFooter } from '@/components/landing/curtain-footer';
import { HeroStage } from '@/components/landing/hero-stage';
import { IndustriesShowcase } from '@/components/landing/industries-showcase';
import { ProgressiveNavbar } from '@/components/landing/progressive-navbar';
import { RevenueCalculator } from '@/components/landing/revenue-calculator';
import { ScrollManifesto } from '@/components/landing/scroll-manifesto';
import { StickyRecoveryStory } from '@/components/landing/sticky-recovery-story';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[var(--cf-bg)] text-[var(--cf-ink)]">
      <ProgressiveNavbar />
      <main>
        <HeroStage />
        <ScrollManifesto />
        <StickyRecoveryStory />
        <RevenueCalculator />
        <IndustriesShowcase />
      </main>
      <CurtainFooter />
    </div>
  );
}
