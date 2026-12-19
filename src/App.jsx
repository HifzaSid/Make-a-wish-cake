import { useCallback, useEffect, useRef, useState } from 'react';
import CakeScene from './components/CakeScene.jsx';
import Confetti from './components/Confetti.jsx';
import WishPanel from './components/WishPanel.jsx';
import { WISHES } from './data/wishes.js';

const TICKER_ITEMS = [
  'make a wish',
  'take a slice',
  'laugh until it hurts',
  'dream out loud',
  'eat the last bite',
  'stay a little longer',
];

const STEPS = [
  { kicker: '01 — Spin', title: 'Drag the cake', sub: 'Any direction you like.' },
  { kicker: '02 — Cut', title: 'Tap the cake', sub: 'Out pop six slices.' },
  { kicker: '03 — Wish', title: 'Pick a slice', sub: 'There is a note inside.' },
];

function Sparkle({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 0c1.05 7.9 4.05 10.95 12 12-7.95 1.05-10.95 4.1-12 12-1.05-7.9-4.05-10.95-12-12C7.95 10.95 10.95 7.9 12 0Z" />
    </svg>
  );
}

function Flower({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true">
      {[0, 60, 120, 180, 240, 300].map((degree) => (
        <ellipse
          key={degree}
          cx="50"
          cy="23"
          rx="15"
          ry="23"
          fill="#F58AA1"
          stroke="#351C2A"
          strokeWidth="2.4"
          transform={`rotate(${degree} 50 50)`}
        />
      ))}
      <circle cx="50" cy="50" r="18" fill="#FFD36B" stroke="#351C2A" strokeWidth="2.4" />
      <circle cx="43.5" cy="47" r="2" fill="#351C2A" />
      <circle cx="56.5" cy="47" r="2" fill="#351C2A" />
      <path d="M44 54.5c3.3 4.4 8.7 4.4 12 0" fill="none" stroke="#351C2A" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="38" cy="54" r="2.6" fill="#FF9EBB" opacity="0.8" />
      <circle cx="62" cy="54" r="2.6" fill="#FF9EBB" opacity="0.8" />
    </svg>
  );
}

function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <Flower />
    </span>
  );
}

function ArrowUpRight() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 18 18 6M8 6h10v10" />
    </svg>
  );
}

function ArrowRight() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 12h15M13 6l6 6-6 6" />
    </svg>
  );
}

function scrollPageTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function Ticker() {
  return (
    <div className="ticker" aria-hidden="true">
      <div className="ticker-track">
        {[0, 1].map((group) => (
          <div className="ticker-group" key={group}>
            {TICKER_ITEMS.map((item) => (
              <span className="ticker-item" key={item}>
                <i>✦</i>
                {item}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function App() {
  const [phase, setPhase] = useState('whole');
  const [selected, setSelected] = useState(null);
  const [opened, setOpened] = useState([]);
  const [burst, setBurst] = useState(null);
  const [attention, setAttention] = useState(0);
  const [panelOpen, setPanelOpen] = useState(false);

  const heroWrapRef = useRef(null);
  const scrollRef = useRef(0);

  /* Scroll-linked motion for the 3D cake and the hero copy. */
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const wrap = heroWrapRef.current;
      if (!wrap) return;
      const total = Math.max(1, wrap.offsetHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, window.scrollY / total));
      scrollRef.current = progress;
      wrap.style.setProperty('--hero-progress', progress.toFixed(3));
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  /* Reveal sections and cards as they scroll into view. */
  useEffect(() => {
    const items = Array.from(document.querySelectorAll('.reveal'));
    if (!('IntersectionObserver' in window)) {
      items.forEach((item) => item.classList.add('is-visible'));
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -36px 0px' },
    );
    items.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!burst) return undefined;
    const timer = window.setTimeout(() => setBurst(null), 2300);
    return () => window.clearTimeout(timer);
  }, [burst]);

  const fireBurst = useCallback((count = 110, big = false, yFraction = 0.5) => {
    setBurst({
      id: Date.now() + Math.random(),
      count,
      big,
      x: window.innerWidth / 2,
      y: window.innerHeight * (window.innerWidth < 720 ? 0.52 : yFraction),
    });
  }, []);

  const handleCut = useCallback(() => {
    if (phase !== 'whole') return;
    setPhase('cut');
    setAttention((value) => value + 1);
    fireBurst(120, false, 0.48);
  }, [phase, fireBurst]);

  const handleSelect = useCallback(
    (index) => {
      if (phase !== 'cut' || index < 0 || index >= WISHES.length) return;
      setSelected(index);
      if (!opened.includes(index)) {
        const next = [...opened, index];
        setOpened(next);
        if (next.length === WISHES.length) {
          window.setTimeout(() => fireBurst(150, true, 0.44), 350);
        }
      }
    },
    [phase, opened, fireBurst],
  );

  const handleReset = useCallback(() => {
    setPhase('whole');
    setSelected(null);
  }, []);

  const handleStartOver = useCallback(() => {
    handleReset();
    setOpened([]);
    setAttention((value) => value + 1);
    scrollPageTop();
  }, [handleReset]);

  const handleNavCta = useCallback(() => {
    if (phase === 'whole') {
      setPhase('cut');
      fireBurst(110, false, 0.46);
      scrollPageTop();
    } else {
      handleReset();
      scrollPageTop();
    }
  }, [phase, fireBurst, handleReset]);

  const handleLockedClick = useCallback(() => {
    setAttention((value) => value + 1);
    scrollPageTop();
  }, []);

  const handleNext = useCallback(() => {
    if (selected === null) return;
    handleSelect((selected + 1) % WISHES.length);
  }, [selected, handleSelect]);

  const openPanel = useCallback((index) => {
    setPanelOpen(true);
    handleSelect(index);
  }, [handleSelect]);

  const closePanel = useCallback(() => setPanelOpen(false), []);

  const activeStep = phase === 'whole' ? 0 : selected === null || !panelOpen ? 1 : 2;
  const selectedWish = selected !== null ? WISHES[selected] : null;
  const allOpened = opened.length === WISHES.length;

  let hint;
  if (phase === 'whole') {
    hint = 'Drag to spin · Tap cake to cut';
  } else if (selectedWish && panelOpen) {
    hint = `Wish No. ${selectedWish.no} is open`;
  } else {
    hint = 'Tap a slice to open its wish';
  }

  return (
    <div className="page" id="top">
      <div className="hero-scroll" ref={heroWrapRef}>
        <section className={`hero hero--${phase}`} id="cake" aria-label="Make a wish">
          <div className="hero-bg" aria-hidden="true">
            <span className="hero-blob hero-blob--one" />
            <span className="hero-blob hero-blob--two" />
            <span className="hero-blob hero-blob--three" />
          </div>

          <header className="nav">
            <a
              className="brand"
              href="#top"
              aria-label="Sweetish, back to top"
              onClick={(event) => {
                event.preventDefault();
                scrollPageTop();
              }}
            >
              <BrandMark />
              <span className="brand-name">sweetish</span>
            </a>

            <nav className="nav-links" aria-label="Main navigation">
              <a href="#cake">The cake</a>
              <a href="#wishes">Six wishes</a>
              <a href="#toast">A little toast</a>
            </nav>

            <button type="button" className="nav-cta" onClick={handleNavCta}>
              <span>{phase === 'whole' ? 'Cut the cake' : 'Start over'}</span>
              <ArrowUpRight />
            </button>
          </header>

          <div className="hero-copy">
            <p className="eyebrow">
              <Sparkle />
              Today is your day
              <Sparkle />
            </p>
            <h1>
              Make a <em>wish.</em>
            </h1>
          </div>

          <div className="cake-layer">
            <CakeScene
              phase={phase}
              selected={selected}
              onCut={handleCut}
              onSelect={openPanel}
              scrollRef={scrollRef}
            />
          </div>

          <aside className="hero-note">
            <span className="scribble-label">A note before you start</span>
            <p>
              Six slices, six little notes, and one whole day made just for you.
              <span className="hero-note-em"> Go on, make a wish.</span>
            </p>
          </aside>

          <ol className="hero-steps" aria-label="How it works">
            {STEPS.map((step, index) => (
              <li
                key={step.kicker}
                className={`step ${index === activeStep ? 'is-active' : ''} ${
                  index < activeStep ? 'is-done' : ''
                }`}
              >
                <span className="step-dot" aria-hidden="true" />
                <span className="step-copy">
                  <span className="step-kicker">{step.kicker}</span>
                  <span className="step-title">{step.title}</span>
                  <span className="step-sub">{step.sub}</span>
                </span>
              </li>
            ))}
          </ol>

          <div className="hero-doodles" aria-hidden="true">
            <Flower className="doodle doodle--flower-one" />
            <Flower className="doodle doodle--flower-two" />
            <Sparkle className="doodle doodle--star-one" />
            <Sparkle className="doodle doodle--star-two" />
            <svg className="doodle doodle--squiggle" viewBox="0 0 140 40">
              <path d="M5 25c16-26 28 22 44-2s26 22 42-2 22 16 44-4" />
            </svg>
            <span className="mini-sticker">extra sprinkles, please</span>
          </div>

          <p className="cake-hint" key={`${attention}-${hint}`} role="status" aria-live="polite">
            <span className="hint-spark" aria-hidden="true">
              ✦
            </span>
            {hint}
          </p>

          <a className="scroll-cue" href="#wishes">
            <span>Scroll for the wishes</span>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 4v15M6 13l6 6 6-6" />
            </svg>
          </a>
        </section>
      </div>

      <Ticker />

      <section className="wishes-section" id="wishes">
        <div className="section-inner">
          <div className="section-head reveal">
            <div>
              <p className="eyebrow eyebrow--dark">
                <Sparkle />
                The wishes
                <Sparkle />
              </p>
              <h2>
                Six slices,
                <br />
                <em>six little wishes.</em>
              </h2>
            </div>
            <div className="section-aside">
              <p>
                Cut the cake, then tap a slice. Each one holds a little note for you.
                Open them one by one, or go straight for the pink one.
              </p>
              <div className="wish-progress" aria-label={`${opened.length} of ${WISHES.length} wishes opened`}>
                <div className="wish-progress-dots" aria-hidden="true">
                  {WISHES.map((wish, index) => (
                    <span
                      key={wish.no}
                      className={opened.includes(index) ? 'is-opened' : ''}
                      style={{ '--dot': wish.color }}
                    />
                  ))}
                </div>
                <span>{opened.length} of {WISHES.length} opened</span>
              </div>
            </div>
          </div>

          <div className="wish-grid">
            {WISHES.map((wish, index) => {
              const isOpened = opened.includes(index);
              const status = isOpened ? 'opened' : phase === 'cut' ? 'ready' : 'locked';
              return (
                <div
                  className="wish-reveal reveal"
                  style={{ '--delay': `${index * 70}ms` }}
                  key={wish.no}
                >
                  <button
                    type="button"
                    className={`wish-card wish-card--${status}`}
                    style={{ '--accent': wish.color }}
                    onClick={() => (status === 'locked' ? handleLockedClick() : openPanel(index))}
                    aria-label={
                      status === 'locked'
                        ? `Wish ${wish.no}, still sealed. Go to the cake to unwrap it.`
                        : status === 'ready'
                          ? `Open wish ${wish.no}: ${wish.title}`
                          : `Read wish ${wish.no} again: ${wish.title}`
                    }
                  >
                    <span className="wish-card-top">
                      <span>No. {wish.no}</span>
                      <span className="wish-chip">
                        {status === 'opened' ? 'Opened' : status === 'ready' ? 'Ready' : 'Sealed'}
                      </span>
                    </span>

                    {status === 'locked' ? (
                      <span className="wish-locked">
                        <span className="wish-locked-number" aria-hidden="true">
                          {wish.no}
                        </span>
                        <span className="wish-locked-label">Sealed with sprinkles</span>
                        <span className="wish-locked-sub">Cut the cake, then tap this card.</span>
                      </span>
                    ) : (
                      <span className="wish-card-body">
                        <span className="wish-card-title">{wish.title}</span>
                        {status === 'opened' ? (
                          <span className="wish-card-text">{wish.text}</span>
                        ) : (
                          <span className="wish-card-ready">
                            <span>Tap to open this little note</span>
                            <span className="wish-card-arrow" aria-hidden="true">
                              <ArrowRight />
                            </span>
                          </span>
                        )}
                      </span>
                    )}
                  </button>
                </div>
              );
            })}
          </div>

          {allOpened ? (
            <div className="all-open" role="status">
              <span className="all-open-star" aria-hidden="true">
                ✦
              </span>
              <p>Every slice, opened. You deserve every bit of it.</p>
              <button type="button" onClick={handleStartOver}>
                Do it all again
                <ArrowRight />
              </button>
            </div>
          ) : null}
        </div>
      </section>

      <section className="toast-section" id="toast">
        <div className="toast-confetti" aria-hidden="true">
          {Array.from({ length: 14 }, (_, index) => (
            <i key={index} />
          ))}
        </div>
        <div className="toast-inner">
          <p className="eyebrow eyebrow--light reveal">
            <Sparkle />
            A little toast
            <Sparkle />
          </p>
          <blockquote className="toast-quote reveal" style={{ '--delay': '80ms' }}>
            “Here’s to a year that feels like your favorite song, <em>on repeat.</em>”
          </blockquote>
          <p className="toast-body reveal" style={{ '--delay': '160ms' }}>
            May it be gentle with you, loud when you need it, and full of small moments that make
            you stop and think: yes, this is a good life.
          </p>
          <p className="toast-sign reveal" style={{ '--delay': '240ms' }}>
            with love, always <span aria-hidden="true">♥</span>
          </p>

          <footer className="site-footer reveal" style={{ '--delay': '300ms' }}>
            <a
              className="brand brand--light"
              href="#top"
              onClick={(event) => {
                event.preventDefault();
                scrollPageTop();
              }}
            >
              <BrandMark />
              <span className="brand-name">sweetish</span>
            </a>
            <p>Made with sugar, sprinkles and a little code.</p>
            <button type="button" className="footer-top" onClick={scrollPageTop}>
              Back to the cake
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 20V5M6 11l6-6 6 6" />
              </svg>
            </button>
          </footer>
        </div>
      </section>

      <WishPanel
        wish={panelOpen ? selectedWish : null}
        index={selected ?? 0}
        total={WISHES.length}
        openedCount={opened.length}
        onClose={closePanel}
        onNext={handleNext}
      />

      <Confetti burst={burst} />
    </div>
  );
}
