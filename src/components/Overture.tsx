import { useEffect, useRef } from 'react';
import '@fontsource/archivo/latin-900.css';

const WORD = 'VOLTA';

const NAV = [
  { label: 'Εκδηλώσεις', href: '/browse', glyph: 'calendar' },
  { label: 'Πανηγύρια', href: '/categories?category=panigyria', glyph: 'sun' },
  { label: 'Μουσική', href: '/categories?category=music', glyph: 'music' },
  { label: 'Γεύσεις', href: '/categories?category=food', glyph: 'glass' },
  { label: 'Πολιτισμός', href: '/categories?category=culture', glyph: 'columns' },
  { label: 'Οικογένεια', href: '/categories?category=family', glyph: 'people' },
  { label: 'Εξορμήσεις', href: '/categories?category=outings', glyph: 'tree' },
  { label: 'Καταχώρηση', href: '/submit', glyph: 'plus' },
];
const NAV_FOCUS = NAV.findIndex((item) => item.glyph === 'music');

function NavGlyph({ name }: { name: string }) {
  const props = {
    width: 18,
    height: 18,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.5,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true as const,
  };
  if (name === 'calendar') {
    return (
      <svg {...props}>
        <rect x="4" y="5" width="16" height="15" rx="2.5" />
        <path d="M4 10h16" />
        <path d="M8 5V3.5M16 5V3.5" />
      </svg>
    );
  }
  if (name === 'sun') {
    return (
      <svg {...props}>
        <circle cx="12" cy="12" r="3" />
        <path d="M12 4.5v1.8M12 17.7v1.8M4.5 12h1.8M17.7 12h1.8M6.7 6.7l1.3 1.3M16 16l1.3 1.3M17.3 6.7 16 8M8 16l-1.3 1.3" />
      </svg>
    );
  }
  if (name === 'music') {
    return (
      <svg {...props}>
        <path d="M7 16.5V8M12 18V6M17 16.5V10" />
      </svg>
    );
  }
  if (name === 'people') {
    return (
      <svg {...props}>
        <circle cx="9" cy="8.5" r="2.2" />
        <circle cx="15.5" cy="9.2" r="1.7" />
        <path d="M4.8 18.5c.6-2.4 2.3-3.6 4.2-3.6s3.6 1.2 4.2 3.6" />
        <path d="M14.2 15.4c1.1-.3 2.3 0 3.1 1 .6.8 1 1.5 1.2 2.1" />
      </svg>
    );
  }
  if (name === 'glass') {
    return (
      <svg {...props}>
        <path d="M8 4h8l-2.1 6.4a2.1 2.1 0 0 1-3.8 0L8 4z" />
        <path d="M12 12.5V18M9.2 20h5.6" />
      </svg>
    );
  }
  if (name === 'columns') {
    return (
      <svg {...props}>
        <path d="M4.5 9 12 4l7.5 5" />
        <path d="M7.5 9.5v9M16.5 9.5v9" />
        <path d="M5 18.5h14" />
      </svg>
    );
  }
  if (name === 'tree') {
    return (
      <svg {...props}>
        <path d="M3.5 17.5h17" />
        <path d="M4.5 17.5 10 8l2.6 3.4L15 8.8l4.5 8.7" />
      </svg>
    );
  }
  return (
    <svg {...props}>
      <path d="M12 6.5v11M6.5 12h11" />
    </svg>
  );
}

const LINE = 'Βρες πού να βολτάρεις σήμερα';
const FILLS = [
  { src: '/media/hero-concert.jpg', aspect: 1.5 },
  { src: '/media/hero-lights.jpg', aspect: 1.5 },
  { src: '/media/hero-hands.jpg', aspect: 1.5 },
  { src: '/media/stack-dj.jpg', aspect: 1.5 },
  { src: '/media/stack-club.jpg', aspect: 1.5 },
  { src: '/media/stack-guitar.jpg', aspect: 1.5 },
  { src: '/media/stack-wine.jpg', aspect: 1.5 },
  { src: '/media/stack-lasers.jpg', aspect: 1.333 },
  { src: '/media/stack-confetti.jpg', aspect: 1.5 },
];

function Masked({ text, marker, fills = false }: { text: string; marker: string; fills?: boolean }) {
  return (
    <>
      {text.split('').map((char, index) => (
        <span className="ov-mask" key={`${marker}-${index}`}>
          <span className="ov-rise" data-ov={marker}>
            {fills ? (
              <>
                <span className="ov-solid">{char}</span>
                {FILLS.map((fill, fillIndex) => (
                  <span
                    key={fill.src}
                    className={fillIndex === 0 ? 'ov-ink is-on' : 'ov-ink'}
                    data-fill={fillIndex}
                    data-aspect={fill.aspect}
                    style={{ backgroundImage: `url("${fill.src}")` }}
                  >
                    {char}
                  </span>
                ))}
              </>
            ) : (
              char
            )}
          </span>
        </span>
      ))}
    </>
  );
}

export default function Overture() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const word = root.querySelector<HTMLElement>('.ov-hero-word');
    if (!word) return;

    const place = () => {
      const wordBox = word.getBoundingClientRect();
      word.querySelectorAll<HTMLElement>('.ov-ink').forEach((ink) => {
        const mask = ink.parentElement?.parentElement;
        if (!mask) return;
        const aspect = Number(ink.dataset.aspect) || 1.5;
        let coverW = wordBox.width;
        let coverH = coverW / aspect;
        if (coverH < wordBox.height) {
          coverH = wordBox.height;
          coverW = coverH * aspect;
        }
        const box = mask.getBoundingClientRect();
        const extraX = (coverW - wordBox.width) / 2;
        const extraY = (coverH - wordBox.height) / 2;
        ink.style.backgroundSize = `${coverW}px ${coverH}px`;
        ink.style.backgroundPosition = `${wordBox.left - box.left - extraX}px ${wordBox.top - box.top - extraY}px`;
      });
    };

    place();
    const observer = new ResizeObserver(place);
    observer.observe(word);
    let current = 0;
    let timer = 0;
    let swap = 0;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduced) {
      timer = window.setInterval(() => {
        const next = (current + 1) % FILLS.length;
        word.querySelectorAll<HTMLElement>('.ov-ink').forEach((node) => {
          if (Number(node.dataset.fill) === next) {
            node.style.zIndex = '2';
            node.classList.add('is-on');
          }
        });
        swap = window.setTimeout(() => {
          word.querySelectorAll<HTMLElement>('.ov-ink').forEach((node) => {
            if (Number(node.dataset.fill) !== next) {
              node.classList.remove('is-on');
              node.style.zIndex = '1';
            }
          });
          current = next;
        }, 1200);
      }, 3000);
    }

    return () => {
      observer.disconnect();
      window.clearInterval(timer);
      window.clearTimeout(swap);
    };
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const nav = root.querySelector<HTMLElement>('.ov-nav');
    if (!nav) return;
    const slots = [...nav.querySelectorAll<HTMLElement>('.ov-slot')];
    const mobileQuery = window.matchMedia('(max-width: 720px)');
    let centered = false;

    const paint = () => {
      if (!mobileQuery.matches) return;
      const mid = nav.scrollTop + nav.clientHeight / 2;
      let best = 0;
      let bestDist = Number.POSITIVE_INFINITY;
      slots.forEach((slot, index) => {
        const center = slot.offsetTop + slot.offsetHeight / 2;
        const dist = Math.abs(center - mid);
        if (dist < bestDist) {
          best = index;
          bestDist = dist;
        }
      });
      slots.forEach((slot, index) => {
        const link = slot.querySelector<HTMLElement>('.ov-link');
        if (!link) return;
        const depth = String(Math.min(2, Math.abs(index - best)));
        if (link.dataset.depth !== depth) link.dataset.depth = depth;
      });
    };

    const centerOn = (index: number) => {
      const slot = slots[index];
      if (!slot) return;
      nav.scrollTop = slot.offsetTop - (nav.clientHeight - slot.offsetHeight) / 2;
    };

    const sync = () => {
      if (!mobileQuery.matches) {
        nav.scrollTop = 0;
        centered = false;
        return;
      }
      if (!centered) {
        centerOn(NAV_FOCUS);
        centered = true;
      }
      paint();
    };

    sync();
    const frame = requestAnimationFrame(sync);
    nav.addEventListener('scroll', paint, { passive: true });
    mobileQuery.addEventListener('change', sync);
    return () => {
      cancelAnimationFrame(frame);
      nav.removeEventListener('scroll', paint);
      mobileQuery.removeEventListener('change', sync);
    };
  }, []);

  return (
    <div className="ov" ref={rootRef} id="top">
      <style>{CSS}</style>
      <section className="ov-hero" aria-label="What's On Cyprus">
        <nav className="ov-nav" aria-label="Κύρια">
          <span className="ov-nav-pad" aria-hidden="true" />
          {NAV.map((item, index) => (
            <span key={item.href} className="ov-slot">
              <a
                href={item.href}
                className="ov-link"
                data-depth={Math.min(2, Math.abs(index - NAV_FOCUS))}
              >
                <span className="ov-ico" aria-hidden="true">
                  <NavGlyph name={item.glyph} />
                </span>
                <span className="ov-mask">
                  <span className="ov-rise" data-ov="line">
                    {item.label}
                  </span>
                </span>
              </a>
            </span>
          ))}
          <span className="ov-nav-pad" aria-hidden="true" />
        </nav>
        <h1 className="ov-hero-word" aria-label={WORD}>
          <Masked text={WORD} marker="hero" fills />
        </h1>
        <div className="ov-foot">
          <img className="ov-mark" src="/favicon.png" alt="" width={36} height={36} />
          <p>
            <span className="ov-mask">
              <span className="ov-rise" data-ov="line">
                {LINE}
              </span>
            </span>
          </p>
        </div>
      </section>
    </div>
  );
}

const CSS = `
.ov-hero {
  min-height: 100dvh;
  display: grid;
  grid-template-rows: auto 1fr auto;
  padding: 28px 40px 32px;
  background: #e7e0d1;
  color: #16120c;
}
.ov-nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: nowrap;
  gap: 12px;
  font-family: Inter, ui-sans-serif, system-ui, sans-serif;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.08em;
  line-height: 1;
  text-transform: uppercase;
}
.ov-slot {
  display: contents;
}
.ov-nav-pad {
  display: none;
}
.ov-link {
  display: inline-flex;
  align-items: center;
  color: inherit;
  line-height: 1;
  text-decoration: none;
  white-space: nowrap;
}
.ov-ico {
  display: none;
}
.ov-hero-word {
  display: flex;
  align-items: center;
  justify-content: center;
  align-self: center;
  margin: 0;
  font-family: Archivo, sans-serif;
  font-weight: 900;
  font-size: clamp(72px, 18vw, 248px);
  line-height: 0.82;
  letter-spacing: -0.045em;
  text-transform: uppercase;
}
.ov-foot {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}
.ov-mark {
  width: 34px;
  height: 34px;
  object-fit: contain;
}
.ov-foot p {
  margin: 0;
  font-family: Inter, ui-sans-serif, system-ui, sans-serif;
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 0.01em;
  text-align: center;
}
.ov-foot .ov-mask {
  line-height: 1.45;
  padding: 0.08em 0.15em 0.18em;
}
.ov-hero-word .ov-rise {
  display: grid;
}
.ov-hero-word .ov-solid,
.ov-hero-word .ov-ink {
  grid-area: 1 / 1;
}
.ov-solid {
  color: #16120c;
}
.ov-ink {
  background-repeat: no-repeat;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  -webkit-text-fill-color: transparent;
  opacity: 0;
  transition: opacity 1.2s ease;
}
.ov-ink.is-on {
  opacity: 1;
}
.ov-mask {
  display: inline-block;
  overflow: hidden;
  vertical-align: bottom;
  line-height: 0.86;
}
.ov-rise {
  display: block;
}
@media (max-width: 720px) {
  .ov-hero {
    grid-template-rows: auto 1fr auto;
    padding: 148px 16px 56px;
    overflow-x: clip;
    container-type: inline-size;
  }
  .ov-hero-word {
    order: 1;
    width: 100%;
    min-width: 0;
    font-size: clamp(80px, 23vw, 104px);
    font-size: clamp(80px, 26.5cqi, 124px);
    letter-spacing: -0.06em;
  }
  .ov-foot {
    order: 3;
    align-self: end;
  }
  .ov-nav {
    --ov-nav-h: 228px;
    --ov-slot-h: 46px;
    order: 2;
    align-self: end;
    margin-bottom: 18px;
    position: relative;
    width: min(100%, 360px);
    height: var(--ov-nav-h);
    margin-inline: auto;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-start;
    gap: 0;
    padding: 0;
    border: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    scroll-snap-type: y mandatory;
    scrollbar-width: none;
    touch-action: pan-y;
    font-size: 16px;
    font-weight: 600;
    letter-spacing: -0.01em;
    line-height: 1.2;
    text-transform: none;
    -webkit-mask-image: linear-gradient(to bottom, transparent 0%, #000 14%, #000 86%, transparent 100%);
    mask-image: linear-gradient(to bottom, transparent 0%, #000 14%, #000 86%, transparent 100%);
  }
  .ov-nav::-webkit-scrollbar { display: none; }
  .ov-nav-pad {
    display: block;
    flex: none;
    width: 100%;
    height: calc((var(--ov-nav-h) - var(--ov-slot-h)) / 2);
  }
  .ov-slot {
    display: grid;
    place-items: center;
    position: relative;
    flex: none;
    width: 100%;
    height: var(--ov-slot-h);
    scroll-snap-align: center;
    scroll-snap-stop: normal;
  }
  .ov-slot:has([data-depth="1"]) { z-index: 3; }
  .ov-slot:has([data-depth="0"]) { z-index: 5; }
  .ov-nav .ov-mask {
    line-height: 1.25;
    padding: 0.08em 0 0.12em;
  }
  .ov-link {
    width: 74%;
    height: 46px;
    justify-content: flex-start;
    gap: 12px;
    padding: 0 16px 0 10px;
    border-radius: 16px;
    background: #b7b1a6;
    color: #1c1914;
    box-shadow: 0 8px 16px rgba(22, 18, 12, 0.06);
    transition: width 0.18s ease, height 0.18s ease, background 0.18s ease, box-shadow 0.18s ease;
  }
  .ov-link[data-depth="1"] {
    width: 88%;
    height: 50px;
    background: rgba(255, 252, 247, 0.92);
    color: #2c2823;
  }
  .ov-link[data-depth="0"] {
    width: 100%;
    height: 58px;
    background: #fff;
    color: #16120c;
    font-weight: 700;
    box-shadow: 0 16px 32px rgba(22, 18, 12, 0.16);
  }
  .ov-ico {
    display: grid;
    place-items: center;
    flex: none;
    width: 28px;
    height: 28px;
    border-radius: 8px;
    background: #f4efe6;
    color: #16120c;
  }
  .ov-link[data-depth="0"] .ov-ico {
    background: #16120c;
    color: #f4efe6;
  }
}
`;
