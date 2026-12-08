import Contact from '@/components/Contact';
import Hero from '@/components/Hero';
import Process from '@/components/Process';
import Services from '@/components/Services';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import Works from '@/components/Works';

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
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
