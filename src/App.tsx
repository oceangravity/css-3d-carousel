import { useEffect, useRef, useState } from 'react';
import { Carousel3D } from './carousel-3d';
import type { Carousel3DOptions } from './carousel-3d';
import './carousel-3d/carousel-3d.css';
import './App.css';

const destinations = [
  { name: 'Spain', flag: '\u{1F1EA}\u{1F1F8}', image: 'https://images.unsplash.com/photo-1543783207-ec64e4d95325?w=600&h=800&fit=crop', description: 'Sun-drenched beaches and vibrant culture along the Mediterranean coast.' },
  { name: 'Maldives', flag: '\u{1F1F2}\u{1F1FB}', image: 'https://images.unsplash.com/photo-1514282401047-d79a71a590e8?w=600&h=800&fit=crop', description: 'Crystal-clear waters and overwater bungalows in paradise.' },
  { name: 'Malta', flag: '\u{1F1F2}\u{1F1F9}', image: 'https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?w=600&h=800&fit=crop', description: 'Historic temples and stunning blue lagoons in the Mediterranean.' },
  { name: 'Indonesia', flag: '\u{1F1EE}\u{1F1E9}', image: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=600&h=800&fit=crop', description: 'Tropical islands with world-class surfing and ancient temples.' },
  { name: 'Turkey', flag: '\u{1F1F9}\u{1F1F7}', image: 'https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?w=600&h=800&fit=crop', description: 'Where East meets West with stunning coastlines and rich history.' },
  { name: 'Barbados', flag: '\u{1F1E7}\u{1F1E7}', image: 'https://images.unsplash.com/photo-1584545284372-f22510eb7c26?w=600&h=800&fit=crop', description: 'Caribbean charm with pink sand beaches and rum distilleries.' },
  { name: 'Greece', flag: '\u{1F1EC}\u{1F1F7}', image: 'https://images.unsplash.com/photo-1533105079780-92b9be482077?w=600&h=800&fit=crop', description: 'Whitewashed villages and turquoise coves around every corner.' },
  { name: 'Portugal', flag: '\u{1F1F5}\u{1F1F9}', image: 'https://images.unsplash.com/photo-1555881400-74d7acaacd8b?w=600&h=800&fit=crop', description: 'Golden Algarve cliffs and charming coastal towns.' },
  { name: 'Thailand', flag: '\u{1F1F9}\u{1F1ED}', image: 'https://images.unsplash.com/photo-1504214208698-ea1916a2195a?w=600&h=800&fit=crop', description: 'Emerald waters, jungle-covered limestone karsts, and golden temples.' },
  { name: 'Mauritius', flag: '\u{1F1F2}\u{1F1FA}', image: 'https://images.unsplash.com/photo-1518509562904-e7ef99cdcc86?w=600&h=800&fit=crop', description: 'Volcanic island paradise with coral reefs and lush forests.' },
  { name: 'Cyprus', flag: '\u{1F1E8}\u{1F1FE}', image: 'https://images.unsplash.com/photo-1598890777032-bde835ba27c2?w=600&h=800&fit=crop', description: 'Mythical birthplace of Aphrodite with golden sandy beaches.' },
  { name: 'Italy', flag: '\u{1F1EE}\u{1F1F9}', image: 'https://images.unsplash.com/photo-1534308983496-4fabb1a015ee?w=600&h=800&fit=crop', description: 'Amalfi Coast dreams, Sardinian coves, and world-renowned cuisine.' },
  { name: 'Croatia', flag: '\u{1F1ED}\u{1F1F7}', image: 'https://images.unsplash.com/photo-1555990538-1a0f4024aab3?w=600&h=800&fit=crop', description: 'Adriatic jewel with medieval walled cities and island-hopping adventures.' },
];

const CONFIG: Carousel3DOptions & {
  showDots: boolean;
  showDescription: boolean;
} = {
  visibleCards: 3,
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
