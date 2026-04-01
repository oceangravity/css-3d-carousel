# CSS 3D Carousel

Componente de carousel 3D con perspectiva, totalmente escrito en TypeScript y agnostico de framework. Funciona con cualquier HTML estatico (Astro SSG, vanilla HTML, React, Vue, etc.).

El carousel toma tarjetas HTML existentes del DOM y les aplica transformaciones 3D (rotateY, scale, translateX) basadas en la posicion de scroll. El JS es minimo: solo lee la posicion del scroll y calcula los transforms.

## Instalacion

```bash
npm install
npm run dev
```

## Estructura del proyecto

```
src/carousel-3d/
  Carousel3D.ts    # Clase principal (agnostica)
  carousel-3d.css  # Estilos del carousel
  types.ts         # Interfaces TypeScript
  index.ts         # Exports publicos
```

## Uso basico

### HTML vanilla

```html
<link rel="stylesheet" href="carousel-3d.css" />

<div id="mi-carousel">
  <div data-carousel-card>
    <img src="/foto1.jpg" alt="Destino 1" />
    <h3>Destino 1</h3>
  </div>
  <div data-carousel-card>
    <img src="/foto2.jpg" alt="Destino 2" />
    <h3>Destino 2</h3>
  </div>
  <div data-carousel-card>
    <img src="/foto3.jpg" alt="Destino 3" />
    <h3>Destino 3</h3>
  </div>
</div>

<script type="module">
  import { Carousel3D } from './carousel-3d/Carousel3D.js';

  const carousel = new Carousel3D(document.getElementById('mi-carousel'), {
    visibleCards: 3,
    showArrows: true,
    onActiveChange: (index) => {
      console.log('Tarjeta activa:', index);
    },
  });
</script>
```

### Astro SSG

El carousel funciona como **progressive enhancement**: las tarjetas se renderizan estaticamente en build time y el JS solo agrega el comportamiento 3D en el cliente.

```astro
---
// src/components/CarouselDestinos.astro
import '../carousel-3d/carousel-3d.css';

const destinos = [
  { nombre: 'Espana', imagen: '/espana.jpg', descripcion: '...' },
  { nombre: 'Grecia', imagen: '/grecia.jpg', descripcion: '...' },
  { nombre: 'Italia', imagen: '/italia.jpg', descripcion: '...' },
  { nombre: 'Portugal', imagen: '/portugal.jpg', descripcion: '...' },
  { nombre: 'Turquia', imagen: '/turquia.jpg', descripcion: '...' },
];
---

<div id="carousel-destinos">
  {destinos.map((dest) => (
    <div data-carousel-card class="card">
      <img src={dest.imagen} alt={dest.nombre} loading="lazy" />
      <div class="card-overlay">
        <h3>{dest.nombre}</h3>
        <p>Click para ver mas</p>
      </div>
    </div>
  ))}
</div>

<!-- Dots (opcional) -->
<div class="c3d-dots" id="carousel-dots">
  {destinos.map((_, i) => (
    <button class="c3d-dot" data-index={i} />
  ))}
</div>

<script>
  import { Carousel3D } from '../carousel-3d/Carousel3D';

  const container = document.getElementById('carousel-destinos');
  const dots = document.querySelectorAll('#carousel-dots .c3d-dot');

  const carousel = new Carousel3D(container, {
    visibleCards: 3,
    showArrows: false,
    showArrowsOnMobile: false,
    onActiveChange: (index) => {
      // Actualizar dots
      dots.forEach((dot, i) => {
        dot.setAttribute('data-active', i === index ? 'true' : 'false');
      });
    },
  });

  // Click en dots para navegar
  dots.forEach((dot) => {
    dot.addEventListener('click', () => {
      const index = parseInt(dot.getAttribute('data-index') || '0', 10);
      carousel.goTo(index);
    });
  });
</script>

<style>
  .card {
    position: relative;
    width: 100%;
    height: 100%;
    border-radius: 25px;
    overflow: hidden;
  }

  .card img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .card-overlay {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    padding: 16px;
    background: linear-gradient(to top, rgba(0,0,0,0.6), transparent);
    color: white;
  }
</style>
```

### React

```tsx
import { useEffect, useRef, useState } from 'react';
import { Carousel3D } from './carousel-3d';
import './carousel-3d/carousel-3d.css';

function MiCarousel({ items }) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<Carousel3D | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!ref.current) return;

    instance.current = new Carousel3D(ref.current, {
      visibleCards: 3,
      showArrows: true,
      onActiveChange: (i) => setActiveIndex(i),
    });

    return () => {
      instance.current?.destroy();
      instance.current = null;
    };
  }, []);

  return (
    <>
      <div ref={ref}>
        {items.map((item) => (
          <div key={item.id} data-carousel-card>
            {/* Tu contenido aqui */}
          </div>
        ))}
      </div>

      <div className="c3d-dots">
        {items.map((_, i) => (
          <button
            key={i}
            className="c3d-dot"
            data-active={i === activeIndex ? 'true' : 'false'}
            onClick={() => instance.current?.goTo(i)}
          />
        ))}
      </div>
    </>
  );
}
```

## Configuracion

### Opciones del constructor (`Carousel3DOptions`)

| Opcion | Tipo | Default | Descripcion |
|--------|------|---------|-------------|
| `visibleCards` | `3 \| 5` | `3` | Cantidad de tarjetas visibles. `3` muestra centro + 1 a cada lado. `5` muestra centro + 2 a cada lado. |
| `infinite` | `boolean` | `true` | Scroll infinito. Al llegar al final continua suavemente desde el inicio y viceversa. Si es `false`, el carousel se detiene en la primera y ultima tarjeta. |
| `showArrows` | `boolean` | `true` | Mostrar/ocultar las flechas de navegacion prev/next. |
| `showArrowsOnMobile` | `boolean` | `true` | Mostrar/ocultar las flechas en pantallas < 640px. Solo aplica si `showArrows` es `true`. |
| `onActiveChange` | `(index: number) => void` | `undefined` | Callback que se ejecuta cuando cambia la tarjeta activa. Recibe el indice (0-based) de la tarjeta centrada. |
| `cardSelector` | `string` | `'[data-carousel-card]'` | Selector CSS para encontrar las tarjetas dentro del contenedor. |

### Opciones del consumidor (dots y descripcion)

Los dots y la descripcion son responsabilidad del consumidor (tu codigo), no del componente core. Esto permite total flexibilidad en como se renderizan.

| Opcion | Donde se maneja | Descripcion |
|--------|----------------|-------------|
| Dots | Tu HTML/componente | Usa la clase `c3d-dots` y `c3d-dot` para los estilos por defecto. Actualiza `data-active="true"` en el callback `onActiveChange`. |
| Descripcion | Tu HTML/componente | Renderiza condicionalmente usando el indice del `onActiveChange`. |

### Atributos `data-*`

Tambien puedes configurar via atributos HTML (util en Astro SSG):

```html
<div data-carousel-3d data-visible-cards="5">
  <!-- tarjetas -->
</div>
```

El atributo `data-visible-cards` se lee automaticamente si no se pasa `visibleCards` en las opciones del constructor.

## Metodos publicos

| Metodo | Descripcion |
|--------|-------------|
| `goTo(index: number)` | Navega suavemente a la tarjeta en el indice dado (0-based). Se limita automaticamente al rango valido. |
| `getActiveIndex(): number` | Retorna el indice de la tarjeta actualmente centrada. |
| `destroy()` | Limpia listeners, restaura el DOM original. Necesario para frameworks con ciclos de vida (React `useEffect` cleanup, etc.). |

## Responsive

El carousel se adapta automaticamente al tamano del contenedor usando `ResizeObserver`:

| Breakpoint | Ancho tarjeta | Alto tarjeta | Perspectiva |
|------------|--------------|-------------|-------------|
| Desktop (1024px+) | 260px | 340px | 1050px |
| Tablet (640-1023px) | 220px | 290px | 800px |
| Mobile (< 640px) | 200px | 260px | 600px |

## Comportamiento

- **Navegacion**: Flechas prev/next, swipe/drag tactil (scroll nativo), click en tarjeta lateral, dots
- **Infinite scroll** (default): Al llegar al final continua desde el inicio sin glitches. Usa virtual scrolling — un espacio de scroll grande con posicionamiento modular, sin reseteo de `scrollLeft`
- **Modo finito** (`infinite: false`): Se detiene en la primera y ultima tarjeta
- **3D**: Las tarjetas laterales rotan en perspectiva (`rotateY`) con escala y opacidad reducidas
- **Progressive enhancement**: El HTML de las tarjetas se renderiza estaticamente. El JS solo agrega el comportamiento 3D

## Estilos CSS incluidos

El archivo `carousel-3d.css` incluye:

- Estilos del carousel (contenedor, perspectiva, scroll invisible)
- Estilos de las flechas de navegacion
- Estilos default para dots (`.c3d-dots`, `.c3d-dot`)
- Media query para mobile (flechas mas pequenas, opcion de ocultar)

Los estilos de las **tarjetas** (imagenes, gradientes, texto) son responsabilidad del consumidor.
