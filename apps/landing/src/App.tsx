import { useApiStatus } from './hooks/useApiStatus';
import { Compare } from './components/Compare';
import { Download } from './components/Download';
import { FaqList } from './components/FaqList';
import { Features } from './components/Features';
import { FinalCta } from './components/FinalCta';
import { Hero } from './components/Hero';
import { Showcase } from './components/Showcase';
import { SiteFooter } from './components/SiteFooter';
import { SiteNav } from './components/SiteNav';
import { Stats } from './components/Stats';

export function App(): React.JSX.Element {
  const status = useApiStatus();
  return (
    <div className="page">
      <a className="skip-link" href="#main">Saltar al contenido</a>
      <SiteNav status={status} />
      <main id="main">
        <span id="top" />
        <Hero />
        <Stats />
        <Features />
        <Showcase />
        <Compare />
        <Download />
        <FaqList />
        <FinalCta />
      </main>
      <SiteFooter />
    </div>
  );
}
