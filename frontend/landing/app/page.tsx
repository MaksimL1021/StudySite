import { Cta } from '@/components/home/Cta';
import { Hero } from '@/components/home/Hero';
import { HowSection } from '@/components/home/HowSection';
import { WhySection } from '@/components/home/WhySection';

export default function HomePage() {
  return (
    <>
      <Hero />
      <WhySection />
      <HowSection />
      <div className="container">
        <hr className="rule" />
      </div>
      <Cta />
    </>
  );
}
