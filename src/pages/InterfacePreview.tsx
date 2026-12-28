import { useMemo, useState } from 'react';
import { Header } from '../components/Header';
import { CategoryDrawer } from '../components/CategoryDrawer';
import type { CategoryFilter } from '../components/CategoryDrawer';
import {
  HeaderConceptComplete,
  HeaderConceptEmblem,
  HeaderConceptSplit,
} from '../components/HeaderConcepts';
import { SHOES } from '../data/shoes';
import { useLang } from '../i18n/LangContext';
import '../styles/concepts.css';

interface InterfacePreviewProps {
  onBack: () => void;
  onOpenIdentity: () => void;
}

type Device = 'desktop' | 'mobile';

function DesktopIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="1.8" y="2.6" width="12.4" height="8.2" rx="1.4" stroke="currentColor" strokeWidth="1.3" />
      <path d="M5.4 13.4h5.2M8 10.8v2.6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

function PhoneIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="4.2" y="1.6" width="7.6" height="12.8" rx="1.8" stroke="currentColor" strokeWidth="1.3" />
      <path d="M7 11.9h2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

/** Quiet mock of page content under each header so the bar is judged in context. */
function MockBody() {
  const { t } = useLang();
  return (
    <div className="ui-mock" aria-hidden="true">
      <div className="ui-mock-copy">
        <p className="ui-mock-kicker">{t.home.kicker}</p>
        <p className="ui-mock-title">{t.home.title}</p>
        <p className="ui-mock-lead">{t.home.lead}</p>
      </div>
      <div className="ui-mock-visual">
        <img src="/shoes/sharqi-najd.jpg" alt="" loading="lazy" />
      </div>
    </div>
  );
}

const CONCEPTS = [
  { key: 'a', id: 'concept-a', Component: HeaderConceptComplete, reference: true },
  { key: 'b', id: 'concept-b', Component: HeaderConceptSplit, reference: false },
  { key: 'c', id: 'concept-c', Component: HeaderConceptEmblem, reference: false },
] as const;

export function InterfacePreview({ onBack, onOpenIdentity }: InterfacePreviewProps) {
  const { t } = useLang();
  const ip = t.interfacePreview;
  const [device, setDevice] = useState<Device>('desktop');
  const [drawerOpen, setDrawerOpen] = useState(false);

  const categoryCounts = useMemo<Record<CategoryFilter, number>>(() => {
    const counts: Record<CategoryFilter, number> = {
      all: SHOES.length,
      eastern: 0,
      sandals: 0,
      formal: 0,
      school: 0,
      casual: 0,
      sport: 0,
      medical: 0,
      boots: 0,
    };
    for (const shoe of SHOES) {
      counts[shoe.category] += 1;
    }
    return counts;
  }, []);

  return (
    <div className="page ui-page">
      <Header onBrandClick={onBack} onBack={onBack} backLabel={t.nav.backToCatalog} />

      <CategoryDrawer
        open={drawerOpen}
        activeCategory="all"
        counts={categoryCounts}
        onSelectCategory={() => {}}
        onClose={() => setDrawerOpen(false)}
        onOpenIdentity={() => {
          setDrawerOpen(false);
          onOpenIdentity();
        }}
      />

      <main className="ui-content">
        <section className="ui-intro">
          <p className="kicker">{ip.kicker}</p>
          <h1 className="title">{ip.title}</h1>
          <p className="lead">{ip.lead}</p>

          <div className="ui-toolbar">
            <span className="ui-toolbar-label">{ip.requiredTitle}</span>
            <ul className="ui-req">
              {ip.required.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="ui-toolbar">
            <span className="ui-toolbar-label">{ip.deviceLabel}</span>
            <div className="ui-device-toggle" role="group" aria-label={ip.deviceLabel}>
              <button
                type="button"
                className={`ui-device-btn${device === 'desktop' ? ' is-active' : ''}`}
                aria-pressed={device === 'desktop'}
                onClick={() => setDevice('desktop')}
              >
                <DesktopIcon />
                {ip.deviceDesktop}
              </button>
              <button
                type="button"
                className={`ui-device-btn${device === 'mobile' ? ' is-active' : ''}`}
                aria-pressed={device === 'mobile'}
                onClick={() => setDevice('mobile')}
              >
                <PhoneIcon />
                {ip.deviceMobile}
              </button>
            </div>
          </div>
        </section>

        {CONCEPTS.map(({ key, id, Component, reference }) => {
          const c = ip.concepts[key];
          return (
            <article key={key} className="ui-concept" aria-labelledby={id}>
              <header className="ui-concept-head">
                <p className="ui-concept-kicker">
                  <span className="ui-concept-index tnums">{c.index}</span>
                  <span className="ui-concept-letter" aria-hidden="true">
                    {c.letter}
                  </span>
                  {reference && <span className="ui-ref-badge">{ip.reference}</span>}
                </p>
                <h2 id={id} className="ui-concept-name">
                  {c.name}
                </h2>
                <p className="ui-concept-desc">{c.desc}</p>
                <ul className="ui-traits">
                  {c.traits.map((trait) => (
                    <li key={trait}>{trait}</li>
                  ))}
                </ul>
              </header>

              <div className={`ui-frame${device === 'mobile' ? ' is-mobile' : ''}`}>
                <Component onMenuClick={() => setDrawerOpen(true)} menuOpen={drawerOpen} />
                <MockBody />
              </div>
            </article>
          );
        })}
      </main>

      <footer className="site-footer">
        <div className="site-footer-inner">
          <p className="footer-tagline ui-footer-note">{ip.footerNote}</p>
        </div>
      </footer>
    </div>
  );
}
