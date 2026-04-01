import type { TransformKeyframe, ResponsiveConfig, Carousel3DOptions } from './types';

const KEYFRAMES_5: TransformKeyframe[] = [
  { translateX: 480, scale: 0.6, rotateY: -25, opacity: 0, zIndex: 5 },
  { translateX: 380, scale: 0.7, rotateY: -25, opacity: 0.6, zIndex: 10 },
  { translateX: 220, scale: 0.8, rotateY: -21, opacity: 1, zIndex: 20 },
  { translateX: 0, scale: 1.0, rotateY: 0, opacity: 1, zIndex: 30 },
  { translateX: -220, scale: 0.8, rotateY: 21, opacity: 1, zIndex: 20 },
  { translateX: -380, scale: 0.7, rotateY: 25, opacity: 0.6, zIndex: 10 },
  { translateX: -480, scale: 0.6, rotateY: 25, opacity: 0, zIndex: 5 },
];

const KEYFRAMES_3: TransformKeyframe[] = [
  { translateX: 320, scale: 0.7, rotateY: -25, opacity: 0, zIndex: 5 },
  { translateX: 220, scale: 0.8, rotateY: -21, opacity: 1, zIndex: 20 },
  { translateX: 0, scale: 1.0, rotateY: 0, opacity: 1, zIndex: 30 },
  { translateX: -220, scale: 0.8, rotateY: 21, opacity: 1, zIndex: 20 },
  { translateX: -320, scale: 0.7, rotateY: 25, opacity: 0, zIndex: 5 },
];

const BREAKPOINTS: { minWidth: number; config: ResponsiveConfig }[] = [
  { minWidth: 1024, config: { cardWidth: 260, cardHeight: 340, containerHeight: 420, perspective: 1050, transformScale: 1.0 } },
  { minWidth: 640, config: { cardWidth: 220, cardHeight: 290, containerHeight: 360, perspective: 800, transformScale: 0.85 } },
  { minWidth: 0, config: { cardWidth: 200, cardHeight: 260, containerHeight: 320, perspective: 600, transformScale: 0.7 } },
];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function interpolateKeyframes(
  keyframes: TransformKeyframe[],
  position: number,
  transformScale: number,
): { translateX: number; scale: number; rotateY: number; opacity: number; zIndex: number } {
  const half = (keyframes.length - 1) / 2;
  const normalized = position + half;

  if (normalized <= 0) return { ...keyframes[0], translateX: keyframes[0].translateX * transformScale };
  if (normalized >= keyframes.length - 1) {
    const last = keyframes[keyframes.length - 1];
    return { ...last, translateX: last.translateX * transformScale };
  }

  const idx = Math.floor(normalized);
  const t = normalized - idx;
  const a = keyframes[idx];
  const b = keyframes[Math.min(idx + 1, keyframes.length - 1)];

  return {
    translateX: lerp(a.translateX, b.translateX, t) * transformScale,
    scale: lerp(a.scale, b.scale, t),
    rotateY: lerp(a.rotateY, b.rotateY, t),
    opacity: lerp(a.opacity, b.opacity, t),
    zIndex: Math.round(lerp(a.zIndex, b.zIndex, t)),
  };
}

export class Carousel3D {
  private container: HTMLElement;
  private visibleCards: 3 | 5;
  private keyframes: TransformKeyframe[];
  private onActiveChange?: (index: number) => void;
  private showArrows: boolean;
  private showArrowsOnMobile: boolean;

  private originalCards: HTMLElement[] = [];
  private cardCount = 0;

  private scrollLayer!: HTMLElement;
  private perspectiveContainer!: HTMLElement;
  private visualCards: HTMLElement[] = [];
  private prevBtn!: HTMLElement;
  private nextBtn!: HTMLElement;

  private currentResponsive!: ResponsiveConfig;
  private activeIndex = 0;
  private resizeObserver!: ResizeObserver;
  private scrollEndTimer: ReturnType<typeof setTimeout> | null = null;
  private savedChildren: Node[] = [];
  private initialized = false;

  constructor(container: HTMLElement, options: Carousel3DOptions = {}) {
    this.container = container;
    this.visibleCards = options.visibleCards
      ?? (parseInt(container.dataset.visibleCards || '3', 10) as 3 | 5);
    this.keyframes = this.visibleCards === 5 ? KEYFRAMES_5 : KEYFRAMES_3;
    this.onActiveChange = options.onActiveChange;
    this.showArrows = options.showArrows ?? true;
    this.showArrowsOnMobile = options.showArrowsOnMobile ?? true;

    const selector = options.cardSelector || '[data-carousel-card]';
    this.originalCards = Array.from(container.querySelectorAll<HTMLElement>(selector));
    this.cardCount = this.originalCards.length;

    if (this.cardCount < 2) return;

    this.currentResponsive = this.getResponsiveConfig();
    this.savedChildren = Array.from(this.container.childNodes).map(n => n.cloneNode(true));

    this.buildDOM();
    this.bindEvents();
    this.initialPosition();
    this.updateTransforms();
    this.initialized = true;
    this.onActiveChange?.(this.activeIndex);
  }

  private getResponsiveConfig(): ResponsiveConfig {
    const width = this.container.offsetWidth;
    for (const bp of BREAKPOINTS) {
      if (width >= bp.minWidth) return bp.config;
    }
    return BREAKPOINTS[BREAKPOINTS.length - 1].config;
  }

  private buildDOM(): void {
    this.container.classList.add('c3d');
    const rc = this.currentResponsive;

    // Perspective container
    this.perspectiveContainer = document.createElement('div');
    this.perspectiveContainer.className = 'c3d-perspective';
    this.perspectiveContainer.style.perspective = `${rc.perspective}px`;
    this.perspectiveContainer.style.height = `${rc.containerHeight}px`;

    // Visual cards layer — one copy only, no triplication
    const visualLayer = document.createElement('div');
    visualLayer.className = 'c3d-visual-layer';

    for (let i = 0; i < this.cardCount; i++) {
      const card = document.createElement('div');
      card.className = 'c3d-card';
      card.style.width = `${rc.cardWidth}px`;
      card.style.height = `${rc.cardHeight}px`;
      card.dataset.realIndex = String(i);

      const inner = this.originalCards[i].cloneNode(true) as HTMLElement;
      inner.classList.add('c3d-card-inner');
      card.appendChild(inner);
      visualLayer.appendChild(card);
      this.visualCards.push(card);
    }

    // Invisible scroll layer — one set of snap items
    this.scrollLayer = document.createElement('div');
    this.scrollLayer.className = 'c3d-scroll';

    const spacerLeft = document.createElement('div');
    spacerLeft.className = 'c3d-spacer';
    spacerLeft.style.minWidth = `calc(50% - ${rc.cardWidth / 2}px)`;
    this.scrollLayer.appendChild(spacerLeft);

    for (let i = 0; i < this.cardCount; i++) {
      const snap = document.createElement('div');
      snap.className = 'c3d-snap-item';
      snap.style.width = `${rc.cardWidth}px`;
      snap.style.minWidth = `${rc.cardWidth}px`;
      this.scrollLayer.appendChild(snap);
    }

    const spacerRight = document.createElement('div');
    spacerRight.className = 'c3d-spacer';
    spacerRight.style.minWidth = `calc(50% - ${rc.cardWidth / 2}px)`;
    this.scrollLayer.appendChild(spacerRight);

    this.perspectiveContainer.appendChild(visualLayer);
    this.perspectiveContainer.appendChild(this.scrollLayer);

    // Nav buttons
    this.prevBtn = document.createElement('button');
    this.prevBtn.className = 'c3d-nav c3d-nav-prev';
    this.prevBtn.setAttribute('aria-label', 'Previous');
    this.prevBtn.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>`;

    this.nextBtn = document.createElement('button');
    this.nextBtn.className = 'c3d-nav c3d-nav-next';
    this.nextBtn.setAttribute('aria-label', 'Next');
    this.nextBtn.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>`;

    if (!this.showArrows) {
      this.prevBtn.style.display = 'none';
      this.nextBtn.style.display = 'none';
    } else if (!this.showArrowsOnMobile) {
      this.prevBtn.classList.add('c3d-nav-hide-mobile');
      this.nextBtn.classList.add('c3d-nav-hide-mobile');
    }

    // Clear container and append
    while (this.container.firstChild) {
      this.container.removeChild(this.container.firstChild);
    }

    const wrapper = document.createElement('div');
    wrapper.className = 'c3d-wrapper';
    wrapper.appendChild(this.prevBtn);
    wrapper.appendChild(this.perspectiveContainer);
    wrapper.appendChild(this.nextBtn);

    this.container.appendChild(wrapper);
  }

  private initialPosition(): void {
    const rc = this.currentResponsive;
    const startIndex = Math.floor(this.cardCount / 2);
    this.scrollLayer.scrollLeft = startIndex * rc.cardWidth;
    this.activeIndex = startIndex;
  }

  private bindEvents(): void {
    this.scrollLayer.addEventListener('scroll', this.handleScroll, { passive: true });

    this.prevBtn.addEventListener('click', () => {
      this.scrollLayer.scrollBy({ left: -this.currentResponsive.cardWidth, behavior: 'smooth' });
    });

    this.nextBtn.addEventListener('click', () => {
      this.scrollLayer.scrollBy({ left: this.currentResponsive.cardWidth, behavior: 'smooth' });
    });

    this.scrollLayer.addEventListener('click', this.handleCardClick);

    this.resizeObserver = new ResizeObserver(() => {
      this.handleResize();
    });
    this.resizeObserver.observe(this.container);
  }

  private handleScroll = (): void => {
    this.updateTransforms();

    if (this.scrollEndTimer) clearTimeout(this.scrollEndTimer);
    this.scrollEndTimer = setTimeout(() => {
      this.handleScrollEnd();
    }, 100);
  };

  private handleScrollEnd(): void {
    const rc = this.currentResponsive;
    const scrollPos = this.scrollLayer.scrollLeft;
    const rawIndex = Math.round(scrollPos / rc.cardWidth);
    const newActive = Math.max(0, Math.min(rawIndex, this.cardCount - 1));

    if (newActive !== this.activeIndex) {
      this.activeIndex = newActive;
      this.onActiveChange?.(this.activeIndex);
    }
  }

  private handleCardClick = (e: MouseEvent): void => {
    const rc = this.currentResponsive;
    const scrollPos = this.scrollLayer.scrollLeft;
    const centerIndex = Math.round(scrollPos / rc.cardWidth);

    // Hide scroll layer momentarily to find the visual card underneath
    this.scrollLayer.style.pointerEvents = 'none';
    const el = document.elementFromPoint(e.clientX, e.clientY);
    this.scrollLayer.style.pointerEvents = '';

    const target = el?.closest('.c3d-card') as HTMLElement | null;
    if (!target) return;

    const cardIdx = this.visualCards.indexOf(target);
    if (cardIdx === -1 || cardIdx === centerIndex) return;

    const diff = cardIdx - centerIndex;
    this.scrollLayer.scrollBy({ left: diff * rc.cardWidth, behavior: 'smooth' });
  };

  private updateTransforms(): void {
    const rc = this.currentResponsive;
    const scrollPos = this.scrollLayer.scrollLeft;
    const centerFloat = scrollPos / rc.cardWidth;

    for (let i = 0; i < this.visualCards.length; i++) {
      const card = this.visualCards[i];
      const position = centerFloat - i;

      const maxRange = (this.keyframes.length - 1) / 2 + 1;
      if (Math.abs(position) > maxRange) {
        card.style.opacity = '0';
        card.style.zIndex = '0';
        card.style.pointerEvents = 'none';
        continue;
      }

      const vals = interpolateKeyframes(this.keyframes, position, rc.transformScale);

      card.style.transform = `translateX(${vals.translateX}px) scale(${vals.scale}) rotateY(${vals.rotateY}deg)`;
      card.style.opacity = String(Math.max(0, Math.min(1, vals.opacity)));
      card.style.zIndex = String(vals.zIndex);
      card.style.pointerEvents = vals.opacity > 0.1 ? 'auto' : 'none';
    }
  }

  private handleResize(): void {
    const newConfig = this.getResponsiveConfig();
    const oldCardWidth = this.currentResponsive.cardWidth;
    this.currentResponsive = newConfig;

    this.perspectiveContainer.style.perspective = `${newConfig.perspective}px`;
    this.perspectiveContainer.style.height = `${newConfig.containerHeight}px`;

    for (const card of this.visualCards) {
      card.style.width = `${newConfig.cardWidth}px`;
      card.style.height = `${newConfig.cardHeight}px`;
    }

    const snapItems = this.scrollLayer.querySelectorAll<HTMLElement>('.c3d-snap-item');
    for (const snap of snapItems) {
      snap.style.width = `${newConfig.cardWidth}px`;
      snap.style.minWidth = `${newConfig.cardWidth}px`;
    }

    const spacers = this.scrollLayer.querySelectorAll<HTMLElement>('.c3d-spacer');
    for (const spacer of spacers) {
      spacer.style.minWidth = `calc(50% - ${newConfig.cardWidth / 2}px)`;
    }

    const ratio = this.scrollLayer.scrollLeft / oldCardWidth;
    this.scrollLayer.style.scrollBehavior = 'auto';
    this.scrollLayer.scrollLeft = ratio * newConfig.cardWidth;
    this.scrollLayer.style.scrollBehavior = '';

    this.updateTransforms();
  }

  getActiveIndex(): number {
    return this.activeIndex;
  }

  goTo(index: number): void {
    const clamped = Math.max(0, Math.min(index, this.cardCount - 1));
    const rc = this.currentResponsive;
    this.scrollLayer.scrollTo({ left: clamped * rc.cardWidth, behavior: 'smooth' });
  }

  destroy(): void {
    if (!this.initialized) return;

    this.resizeObserver.disconnect();
    this.scrollLayer.removeEventListener('scroll', this.handleScroll);
    this.scrollLayer.removeEventListener('click', this.handleCardClick);
    if (this.scrollEndTimer) clearTimeout(this.scrollEndTimer);

    this.container.classList.remove('c3d');
    this.container.innerHTML = '';
    for (const child of this.savedChildren) {
      this.container.appendChild(child.cloneNode(true));
    }
    this.visualCards = [];
    this.initialized = false;
  }
}
