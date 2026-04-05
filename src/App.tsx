import { useEffect, useRef, useState } from 'react';
import { Carousel3D } from './carousel-3d';
import type { Carousel3DOptions } from './carousel-3d';
import './carousel-3d/carousel-3d.css';
import './App.css';

const destinations = [
  { name: 'Spain', flag: '\u{1F1EA}\u{1F1F8}', image: '/images/spain.jpg', description: 'Sun-drenched beaches and vibrant culture along the Mediterranean coast.' },
  { name: 'Maldives', flag: '\u{1F1F2}\u{1F1FB}', image: '/images/maldives.jpg', description: 'Crystal-clear waters and overwater bungalows in paradise.' },
  { name: 'Malta', flag: '\u{1F1F2}\u{1F1F9}', image: '/images/malta.jpg', description: 'Historic temples and stunning blue lagoons in the Mediterranean.' },
  { name: 'Indonesia', flag: '\u{1F1EE}\u{1F1E9}', image: '/images/indonesia.jpg', description: 'Tropical islands with world-class surfing and ancient temples.' },
  { name: 'Turkey', flag: '\u{1F1F9}\u{1F1F7}', image: '/images/turkey.jpg', description: 'Where East meets West with stunning coastlines and rich history.' },
  { name: 'Barbados', flag: '\u{1F1E7}\u{1F1E7}', image: '/images/barbados.jpg', description: 'Caribbean charm with pink sand beaches and rum distilleries.' },
  { name: 'Greece', flag: '\u{1F1EC}\u{1F1F7}', image: '/images/greece.jpg', description: 'Whitewashed villages and turquoise coves around every corner.' },
  { name: 'Portugal', flag: '\u{1F1F5}\u{1F1F9}', image: '/images/portugal.jpg', description: 'Golden Algarve cliffs and charming coastal towns.' },
  { name: 'Thailand', flag: '\u{1F1F9}\u{1F1ED}', image: '/images/thailand.jpg', description: 'Emerald waters, jungle-covered limestone karsts, and golden temples.' },
  { name: 'Mauritius', flag: '\u{1F1F2}\u{1F1FA}', image: '/images/mauritius.jpg', description: 'Volcanic island paradise with coral reefs and lush forests.' },
  { name: 'Cyprus', flag: '\u{1F1E8}\u{1F1FE}', image: '/images/cyprus.jpg', description: 'Mythical birthplace of Aphrodite with golden sandy beaches.' },
  { name: 'Italy', flag: '\u{1F1EE}\u{1F1F9}', image: '/images/italy.jpg', description: 'Amalfi Coast dreams, Sardinian coves, and world-renowned cuisine.' },
  { name: 'Croatia', flag: '\u{1F1ED}\u{1F1F7}', image: '/images/croatia.jpg', description: 'Adriatic jewel with medieval walled cities and island-hopping adventures.' },
];

const CONFIG: Carousel3DOptions & {
  showDots: boolean;
  showDescription: boolean;
} = {
  visibleCards: 5,
  layout: 'frontal',
  infinite: true,
  showArrows: false,
  showArrowsOnMobile: false,
  showDots: true,
  showDescription: false,
};

// Helper: get the 3 initial visible cards (last, first, second) for the placeholder
function getPlaceholderCards() {
  const last = destinations[destinations.length - 1];
  const first = destinations[0];
  const second = destinations[1];
  return { left: last, center: first, right: second };
}

function CardContent({ dest }: { dest: typeof destinations[0] }) {
  return (
    <div className="card-content">
      <img src={dest.image} alt={dest.name} loading="lazy" />
      <div className="card-gradient" />
      <div className="card-info">
        <h3>{dest.flag} {dest.name}</h3>
        <p>Click to learn more</p>
      </div>
    </div>
  );
}

function App() {
  const carouselRef = useRef<HTMLDivElement>(null);
  const instanceRef = useRef<Carousel3D | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!carouselRef.current) return;

    instanceRef.current = new Carousel3D(carouselRef.current, {
      visibleCards: CONFIG.visibleCards,
      layout: CONFIG.layout,
      infinite: CONFIG.infinite,
      showArrows: CONFIG.showArrows,
      showArrowsOnMobile: CONFIG.showArrowsOnMobile,
      placeholderSelector: '#carousel-placeholder',
      onActiveChange: (index) => setActiveIndex(index),
    });

    return () => {
      instanceRef.current?.destroy();
      instanceRef.current = null;
    };
  }, []);

  const ph = getPlaceholderCards();

  return (
    <div className="demo-page">
      {/* Stack: placeholder visible in flow, real carousel overlaid at opacity 0 */}
      <div className="c3d-swap-container">
        {/* Placeholder: visible, in flow, sets container height */}
        <div id="carousel-placeholder" className="c3d-placeholder">
          <div className="c3d-placeholder-card c3d-placeholder-left">
            <CardContent dest={ph.left} />
          </div>
          <div className="c3d-placeholder-card c3d-placeholder-center">
            <CardContent dest={ph.center} />
          </div>
          <div className="c3d-placeholder-card c3d-placeholder-right">
            <CardContent dest={ph.right} />
          </div>
        </div>

        {/* Real carousel: overlaid, opacity 0. JS reveals it and hides placeholder */}
        <div ref={carouselRef} className="c3d-real-hidden">
        {destinations.map((dest) => (
          <div key={dest.name} data-carousel-card className="card-content">
            <img src={dest.image} alt={dest.name} loading="lazy" />
            <div className="card-gradient" />
            <div className="card-info">
              <h3>{dest.flag} {dest.name}</h3>
              <p>Click to learn more</p>
            </div>
          </div>
        ))}
      </div>
      </div>{/* end c3d-swap-container */}

      {CONFIG.showDots && (
        <div className="c3d-dots">
          {destinations.map((_, i) => (
            <button
              key={i}
              className="c3d-dot"
              data-active={i === activeIndex ? 'true' : 'false'}
              onClick={() => instanceRef.current?.goTo(i)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default App;
