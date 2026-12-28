import { useState } from 'react';
import { Header } from '../components/Header';
import { Logo } from '../brand/Logo';
import { useLang } from '../i18n/LangContext';
import '../styles/preview.css';

/** v7 light identity values for every semantic token shown in the palette section. */
const PALETTE = [
  { token: '--color-bg', value: '#F6F4EF', key: 'bg' },
  { token: '--color-surface', value: '#FFFFFF', key: 'surface' },
  { token: '--color-surface-alt', value: '#EFECE6', key: 'surfaceAlt' },
  { token: '--color-ink', value: '#181818', key: 'ink' },
  { token: '--color-ink-secondary', value: '#66635D', key: 'inkSecondary' },
  { token: '--color-line', value: '#E4E0D8', key: 'line' },
  { token: '--color-accent', value: '#7E6545', key: 'accent' },
] as const;

interface IdentityPreviewProps {
  onBack?: () => void;
}

export function IdentityPreview({ onBack }: IdentityPreviewProps) {
  const { t, lang } = useLang();
  const [activeSwatch, setActiveSwatch] = useState(2); // honey tan by default
  const [activeSize, setActiveSize] = useState(42);
  const id = t.identity;

  return (
    <div className="page">
      {/* ---------- sticky header ---------- */}
      <Header
        onBrandClick={onBack}
        onBack={onBack}
        backLabel={t.nav.backToCatalog}
      />

      <main className="content">
        {/* ---------- intro ---------- */}
        <section className="intro">
          <p className="kicker">{id.kicker}</p>
          <h1 className="title">{id.title}</h1>
          <p className="lead">{id.lead}</p>
        </section>

        {/* ---------- 1 · official logo ---------- */}
        <section className="section" aria-labelledby="sec-logo">
          <header className="section-head">
            <span className="section-num">01</span>
            <h2 id="sec-logo" className="section-title">{id.logo.title}</h2>
          </header>
          <p className="note">{id.logo.note}</p>

          <div className="logo-grid">
            <figure className="logo-card">
              <Logo variant="full" height={208} />
              <figcaption>{id.logo.full}</figcaption>
            </figure>
            <figure className="logo-card">
              <Logo variant="mark" height={208} />
              <figcaption>{id.logo.mark}</figcaption>
            </figure>
            <figure className="logo-card is-alt">
              <Logo variant="full" height={196} />
              <figcaption>{id.logo.altSurface}</figcaption>
            </figure>
            <figure className="logo-card logo-card--wide">
              <div className="logo-scale-row">
                <div className="logo-scale">
                  <Logo variant="mark" height={40} decorative />
                  <span>{id.logo.scaleHeader}</span>
                </div>
                <div className="logo-scale">
                  <Logo variant="mark" height={28} decorative />
                  <span>{id.logo.scaleCompact}</span>
                </div>
                <div className="logo-scale">
                  <Logo variant="mark" height={20} decorative />
                  <span>{id.logo.scaleSmall}</span>
                </div>
                <div className="logo-scale">
                  <img className="logo-favicon" src="/favicon.svg" width={36} height={36} alt="" />
                  <span>{id.logo.scaleFavicon}</span>
                </div>
              </div>
              <figcaption>{id.logo.scale}</figcaption>
            </figure>
          </div>
          <p className="fineprint">{id.logo.filesNote}</p>
        </section>

        {/* ---------- 2 · type ---------- */}
        <section className="section" aria-labelledby="sec-type">
          <header className="section-head">
            <span className="section-num">02</span>
            <h2 id="sec-type" className="section-title">{id.type.title}</h2>
          </header>
          <p className="note">{id.type.note}</p>

          <div className="type-stack">
            <div className="type-row">
              <p className="type-role">{id.type.display.role}</p>
              <p className={`type-display${lang === 'ar' ? ' ar' : ''}`}>{id.type.display.sample}</p>
            </div>
            <div className="type-row">
              <p className="type-role">{id.type.text.role}</p>
              <p className="type-text">{id.type.text.sample}</p>
            </div>
            <div className="type-row">
              <p className="type-role">{id.type.ui.role}</p>
              <p className="type-ui">{id.type.ui.sample}</p>
              <div className="price-row tnums">
                {id.type.prices.map((amount) => (
                  <span key={amount} className="price-item">
                    <bdi>{amount}</bdi>{' '}
                    <bdi className="price-currency">{id.type.currency}</bdi>
                  </span>
                ))}
              </div>
              <p className="fineprint">{id.type.priceDemo}</p>
            </div>
          </div>
        </section>

        {/* ---------- 3 · colours ---------- */}
        <section className="section" aria-labelledby="sec-colors">
          <header className="section-head">
            <span className="section-num">03</span>
            <h2 id="sec-colors" className="section-title">{id.colors.title}</h2>
          </header>
          <p className="note">{id.colors.note}</p>

          <div className="palette-grid">
            {PALETTE.map((c) => (
              <figure key={c.key} className="palette-chip">
                <span className="palette-swatch" style={{ background: `var(${c.token})` }} />
                <figcaption>
                  <strong>{id.colors.swatchNames[c.key]}</strong>
                  <span className="hex tnums" dir="ltr">{c.value}</span>
                  <span className="role">{id.colors.role[c.key]}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        {/* ---------- 4 · buttons ---------- */}
        <section className="section" aria-labelledby="sec-buttons">
          <header className="section-head">
            <span className="section-num">04</span>
            <h2 id="sec-buttons" className="section-title">{id.buttons.title}</h2>
          </header>
          <p className="note">{id.buttons.note}</p>

          <div className="button-board">
            <div className="button-cluster">
              <button type="button" className="btn-primary">{id.buttons.primary}</button>
              <code>.btn-primary</code>
            </div>
            <div className="button-cluster">
              <button type="button" className="btn-secondary">{id.buttons.secondary}</button>
              <code>.btn-secondary</code>
            </div>
            <div className="button-cluster">
              <button type="button" className="btn-pill">{id.buttons.pillRotate}</button>
              <button type="button" className="btn-pill">{id.buttons.pill3d}</button>
              <code>.btn-pill</code>
            </div>
            <div className="button-cluster">
              <button type="button" className="btn-primary" disabled>{id.buttons.disabled}</button>
              <code>[disabled]</code>
            </div>
            <div className="button-cluster">
              <button type="button" className="btn-text">
                {id.buttons.textLink}
                <span className="dir-arrow" aria-hidden="true">↗</span>
              </button>
              <code>.btn-text</code>
            </div>
          </div>
          <p className="fineprint">{id.buttons.hoverNote}</p>
        </section>

        {/* ---------- 5 · product colour swatches ---------- */}
        <section className="section" aria-labelledby="sec-swatches">
          <header className="section-head">
            <span className="section-num">05</span>
            <h2 id="sec-swatches" className="section-title">{id.swatches.title}</h2>
          </header>
          <p className="note">{id.swatches.note}</p>

          <div className="swatch-board surface-card">
            <div className="swatch-meta">
              <p className="swatch-label">
                {id.swatches.colourLabel} <strong>{id.swatches.demoColours[activeSwatch].name}</strong>
              </p>
              <p className="sku tnums">
                {id.swatches.sku}: <span dir="ltr">{id.swatches.skuValue}</span>
              </p>
            </div>
            <div className="swatch-row" role="group" aria-label={id.swatches.title}>
              {id.swatches.demoColours.map((c, i) => (
                <button
                  key={c.hex}
                  type="button"
                  className={`colour-swatch${i === activeSwatch ? ' is-active' : ''}`}
                  style={{ background: c.hex }}
                  onClick={() => setActiveSwatch(i)}
                  aria-pressed={i === activeSwatch}
                  aria-label={c.name}
                  title={c.name}
                />
              ))}
            </div>
          </div>
        </section>

        {/* ---------- 6 · size buttons ---------- */}
        <section className="section" aria-labelledby="sec-sizes">
          <header className="section-head">
            <span className="section-num">06</span>
            <h2 id="sec-sizes" className="section-title">{id.sizes.title}</h2>
          </header>
          <p className="note">{id.sizes.note}</p>

          <div className="size-board surface-card">
            <div className="size-meta">
              <p className="size-label">
                {id.sizes.sizeLabel} <strong className="tnums">{activeSize}</strong>
              </p>
              <button type="button" className="btn-text">{id.sizes.guide}</button>
            </div>
            <div className="size-grid" role="group" aria-label={id.sizes.title}>
              {id.sizes.list.map((s) => {
                const unavailable = (id.sizes.unavailable as readonly number[]).includes(s);
                return (
                  <button
                    key={s}
                    type="button"
                    className={`size-btn tnums${s === activeSize ? ' is-selected' : ''}${unavailable ? ' is-unavailable' : ''}`}
                    onClick={() => !unavailable && setActiveSize(s)}
                    disabled={unavailable}
                    aria-pressed={s === activeSize}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
            <dl className="size-legend">
              <div><span className="size-btn demo" aria-hidden="true">42</span><dt>{id.sizes.legendAvailable}</dt></div>
              <div><span className="size-btn demo is-selected" aria-hidden="true">42</span><dt>{id.sizes.legendSelected}</dt></div>
              <div><span className="size-btn demo is-unavailable" aria-hidden="true">40</span><dt>{id.sizes.legendUnavailable}</dt></div>
            </dl>
          </div>
        </section>
      </main>

      <footer className="footer">
        <p>{t.footer.next}</p>
      </footer>
    </div>
  );
}
