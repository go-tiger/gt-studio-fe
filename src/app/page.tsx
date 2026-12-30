import Contact from '@/features/landing/components/Contact';
import Hero from '@/features/landing/components/Hero';
import Process from '@/features/landing/components/Process';
import Services from '@/features/landing/components/Services';
import SiteFooter from '@/shared/components/SiteFooter';
import SiteHeader from '@/shared/components/SiteHeader';
import Works from '@/features/landing/components/Works';

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main id='main'>
        <Hero />
        <div className='grass' aria-hidden='true'></div>
        <Services />
        <Process />
        <Works />
        <Contact />
      </main>
      <SiteFooter />
    </>
  );
}
