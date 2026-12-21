import { useState, type CSSProperties, type ReactNode } from 'react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from 'motion/react';
import type { RarityTier } from '@devdna/shared';
import { cn } from '@/lib/utils';

/**
 * 21st.dev LIVE Component — Holographic Business Card (aakashmehra, ID: 44447)
 * Adapted as a reusable DevDNA Card Studio 3D foil shell accepting custom `front` & `back` faces
 * with all 9 interactive holographic foils (Shards, Rainbow, Stars, Cosmos, Hearts, Shapes, Gold, Silver, Aurora).
 */
export type HoloFoilEffect =
  | 'rainbow'
  | 'stars'
  | 'shards'
  | 'cosmos'
  | 'hearts'
  | 'shapes'
  | 'gold'
  | 'silver'
  | 'aurora';

export const HOLO_FOIL_EFFECTS: { id: HoloFoilEffect; label: string }[] = [
  { id: 'shards', label: 'Shards' },
  { id: 'rainbow', label: 'Rainbow' },
  { id: 'stars', label: 'Stars' },
  { id: 'cosmos', label: 'Cosmos' },
  { id: 'gold', label: 'Gold' },
  { id: 'silver', label: 'Silver' },
  { id: 'aurora', label: 'Aurora' },
  { id: 'shapes', label: 'Shapes' },
  { id: 'hearts', label: 'Hearts' },
];

export const RARITY_TO_FOIL: Record<RarityTier, HoloFoilEffect> = {
  common: 'silver',
  uncommon: 'aurora',
  rare: 'shards',
  epic: 'cosmos',
  legendary: 'gold',
};

const RAINBOW =
  'repeating-linear-gradient(110deg, hsl(0 100% 72%) 0%, hsl(45 100% 68%) 6%, hsl(110 90% 70%) 12%, hsl(185 100% 70%) 18%, hsl(250 100% 76%) 24%, hsl(310 100% 74%) 30%, hsl(360 100% 72%) 36%)';

const svgDataUrl = (body: string, box = '0 0 100 100') =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='${box}'>${body}</svg>`)}")`;

const SHAPES = svgDataUrl(
  "<path d='M8 2Q9 7 14 8Q9 9 8 14Q7 9 2 8Q7 7 8 2Z'/><path d='M24 19L29 24L24 29L19 24Z'/><circle cx='24' cy='8' r='1.6'/><circle cx='8' cy='24' r='1.6'/>",
  '0 0 32 32',
);

const HEART =
  'M12 21s-7.5-4.6-10-9.3C.3 8.4 2.2 4.5 6 4.5c2.1 0 3.5 1.1 6 3.4 2.5-2.3 3.9-3.4 6-3.4 3.8 0 5.7 3.9 4 7.2C19.5 16.4 12 21 12 21z';
const HEARTS = svgDataUrl(
  `<path transform='translate(6 6) rotate(-14 20 20) scale(1.7)' d='${HEART}'/><path transform='translate(58 56) rotate(12 18 18) scale(1.5)' d='${HEART}'/>`,
);

const STAR = 'M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9.2l7.1-.6z';
const STARS = svgDataUrl(
  [
    [4, 6, 1.3, -8],
    [56, 40, 0.9, 14],
    [26, 66, 0.65, 4],
    [80, 8, 0.55, -18],
  ]
    .map(
      ([x, y, k, r]) =>
        `<path transform='translate(${x} ${y}) rotate(${r} 12 12) scale(${k})' d='${STAR}'/>`,
    )
    .join(''),
);

// Lightweight crisp Voronoi faceted glass SVG tile for crushed-glass Shards foil
const SHARDS_SVG = svgDataUrl(
  "<polygon points='0,0 42,8 28,44 0,34' fill='#707070'/><polygon points='42,8 84,0 68,38 28,44' fill='#a6a6a6'/><polygon points='84,0 100,0 100,48 68,38' fill='#5c5c5c'/><polygon points='0,34 28,44 18,82 0,100' fill='#969696'/><polygon points='28,44 68,38 58,76 18,82' fill='#646464'/><polygon points='68,38 100,48 100,100 58,76' fill='#b4b4b4'/><polygon points='18,82 58,76 48,100 0,100' fill='#7e7e7e'/><polygon points='58,76 100,100 48,100' fill='#545454'/>",
  '0 0 100 100',
);

const mask = (image: string, size?: string, position?: string): CSSProperties => ({
  WebkitMaskImage: image,
  maskImage: image,
  WebkitMaskSize: size,
  maskSize: size,
  WebkitMaskPosition: position,
  maskPosition: position,
});

const spotMask = mask(
  'radial-gradient(farthest-corner circle at var(--mx) var(--my), #000 0%, rgba(0,0,0,.4) 55%, transparent 100%)',
);

const FOIL_LAYERS: Record<HoloFoilEffect, { k: number; spot: boolean; layer: CSSProperties }> = {
  rainbow: {
    k: 0.45,
    spot: true,
    layer: {
      backgroundImage: `${RAINBOW}, repeating-linear-gradient(-45deg, rgba(255,255,255,.07) 0 1px, transparent 1px 4px)`,
      backgroundSize: '300% 300%, auto',
      backgroundPosition: 'var(--mx) var(--my), 0 0',
    },
  },
  stars: {
    k: 0.8,
    spot: true,
    layer: {
      backgroundImage: RAINBOW,
      backgroundSize: '220% 220%',
      backgroundPosition: 'var(--mx) var(--my)',
      ...mask(
        STARS,
        'calc(26 * var(--mm)) calc(26 * var(--mm))',
        'calc(var(--px) * -4 * var(--mm)) calc(var(--py) * -4 * var(--mm))',
      ),
    },
  },
  shards: {
    k: 0.6,
    spot: true,
    layer: {
      backgroundImage:
        'linear-gradient(#5a5a5a, #5a5a5a),' +
        'repeating-linear-gradient(125deg, hsl(185 100% 80%) 0%, hsl(150 90% 80%) 5%, hsl(270 100% 85%) 10%, hsl(330 100% 85%) 15%, hsl(55 100% 82%) 20%, hsl(185 100% 80%) 25%),' +
        SHARDS_SVG,
      backgroundBlendMode: 'screen, difference, normal',
      backgroundSize: 'auto, 300% 300%, 140px 140px',
      backgroundPosition: '0 0, var(--mx) var(--my), 0 0',
    },
  },
  cosmos: {
    k: 0.85,
    spot: false,
    layer: {
      backgroundImage:
        'radial-gradient(circle, #fff 0 .7px, transparent 1.2px), radial-gradient(circle, #fff 0 .5px, transparent 1px), radial-gradient(circle, #fff 0 1px, transparent 1.6px),' +
        'radial-gradient(ellipse 45% 55% at calc(20% + var(--px) * 25%) calc(30% + var(--py) * 20%), hsl(275 90% 65% / .75), transparent 70%),' +
        'radial-gradient(ellipse 40% 50% at calc(80% - var(--px) * 30%) calc(70% - var(--py) * 25%), hsl(320 95% 66% / .65), transparent 70%),' +
        'radial-gradient(ellipse 35% 45% at calc(55% + var(--px) * 10%) calc(20% + var(--py) * 40%), hsl(180 90% 58% / .55), transparent 70%),' +
        'linear-gradient(hsl(245 60% 18% / .35), hsl(245 60% 18% / .35))',
      backgroundSize: '13px 17px, 7px 11px, 29px 23px, auto, auto, auto, auto',
      backgroundPosition: '0 0, 3px 5px, 9px 4px, 0 0, 0 0, 0 0, 0 0',
    },
  },
  hearts: {
    k: 0.75,
    spot: true,
    layer: {
      backgroundImage:
        'linear-gradient(120deg, hsl(335 100% 74%), hsl(290 100% 78%), hsl(200 100% 76%), hsl(350 100% 74%), hsl(45 100% 74%))',
      backgroundSize: '250% 250%',
      backgroundPosition: 'var(--mx) var(--my)',
      ...mask(
        HEARTS,
        'calc(22 * var(--mm)) calc(22 * var(--mm))',
        'calc(var(--px) * -4 * var(--mm)) calc(var(--py) * -4 * var(--mm))',
      ),
    },
  },
  shapes: {
    k: 0.8,
    spot: true,
    layer: {
      backgroundImage: RAINBOW,
      backgroundSize: '200% 200%',
      backgroundPosition: 'calc(var(--px) * 300%) var(--my)',
      ...mask(SHAPES, '32px 32px', 'calc(var(--px) * -16px) calc(var(--py) * -16px)'),
    },
  },
  gold: {
    k: 0.62,
    spot: false,
    layer: {
      backgroundImage:
        'linear-gradient(115deg, transparent 30%, rgba(255,214,120,.45) 41%, rgba(255,248,225,.95) 48%, rgba(255,232,160,.85) 51%, rgba(196,140,40,.5) 58%, transparent 70%), linear-gradient(rgba(214,168,72,.14), rgba(214,168,72,.14))',
      backgroundSize: '250% 250%, auto',
      backgroundPosition: 'var(--mx) var(--my), 0 0',
    },
  },
  silver: {
    k: 0.65,
    spot: false,
    layer: {
      backgroundImage:
        'linear-gradient(115deg, transparent 30%, rgba(214,222,236,.45) 41%, rgba(255,255,255,.92) 48%, rgba(236,242,250,.85) 51%, rgba(140,152,170,.42) 58%, transparent 70%),' +
        'repeating-linear-gradient(0deg, rgba(255,255,255,.14) 0 1px, rgba(120,130,150,.06) 1px 2px, transparent 2px 3px),' +
        'linear-gradient(rgba(186,198,216,.18), rgba(186,198,216,.18))',
      backgroundSize: '250% 250%, auto, auto',
      backgroundPosition: 'var(--mx) var(--my), 0 0, 0 0',
    },
  },
  aurora: {
    k: 0.62,
    spot: false,
    layer: {
      backgroundImage:
        'linear-gradient(165deg, transparent 18%, rgba(70,255,180,.72) 32%, transparent 44%, rgba(80,200,255,.58) 56%, transparent 68%, rgba(170,110,255,.72) 80%, transparent 92%),' +
        'linear-gradient(195deg, transparent 25%, rgba(140,90,255,.48) 40%, transparent 52%, rgba(60,240,200,.52) 66%, transparent 80%)',
      backgroundSize: '100% 260%, 100% 220%',
      backgroundPosition: '0 calc(var(--py) * 100%), 0 calc(100% - var(--px) * 100%)',
    },
  },
};

const MAX_TILT = 8;
const HOVER_SCALE = 1.015;
const HOLO_REST = 0.12;

const glareStyle: CSSProperties = {
  backgroundImage:
    'radial-gradient(farthest-corner circle at var(--mx) var(--my), rgba(255,255,255,.22) 0%, rgba(255,255,255,.05) 30%, transparent 58%)',
  opacity: 'calc(var(--holo) * var(--fx))',
};

function CardFace({
  back,
  effect,
  enableGlare,
  opacity,
  className,
  children,
}: {
  back?: boolean;
  effect: HoloFoilEffect;
  enableGlare: boolean;
  opacity: MotionValue<number>;
  className?: string;
  children: ReactNode;
}) {
  return (
    <motion.span
      className={cn(
        'absolute inset-0 block overflow-hidden rounded-3xl border border-sky-200/20 bg-[#0D1526] text-left [backface-visibility:hidden] [-webkit-backface-visibility:hidden]',
        'shadow-[0_26px_60px_-20px_rgba(2,6,23,0.72),0_4px_18px_rgba(0,0,0,0.45)]',
        className,
      )}
      style={
        {
          transform: back ? 'rotateY(180deg)' : 'translateZ(0)',
          opacity,
        } as never
      }
    >
      {children}
      {enableGlare && (
        <>
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 mix-blend-screen"
            style={{
              opacity: `calc(var(--holo) * var(--fx) * ${FOIL_LAYERS[effect].k})`,
              ...(FOIL_LAYERS[effect].spot && spotMask),
            }}
          >
            <span className="absolute inset-0" style={FOIL_LAYERS[effect].layer} />
          </span>
          <span aria-hidden className="pointer-events-none absolute inset-0" style={glareStyle} />
        </>
      )}
    </motion.span>
  );
}

export interface HoloCardSlotProps {
  front: ReactNode;
  back?: ReactNode;
  effect?: HoloFoilEffect;
  intensity?: number;
  idleGlow?: number;
  /** Toggle hover flashlight glare & holographic foil overlay on/off. */
  enableGlare?: boolean;
  defaultFlipped?: boolean;
  aspectClassName?: string;
  className?: string;
  ariaLabelFront?: string;
  ariaLabelBack?: string;
}

export function HoloCardSlot({
  front,
  back,
  effect = 'cosmos',
  intensity = 0.45,
  idleGlow = HOLO_REST,
  enableGlare = true,
  defaultFlipped = false,
  aspectClassName = 'aspect-[91/55]',
  className,
  ariaLabelFront = 'Interactive holographic DevDNA card. Click to flip.',
  ariaLabelBack = 'Back of holographic DevDNA card. Click to flip to front.',
}: HoloCardSlotProps) {
  const reduceMotion = useReducedMotion();
  const [flipped, setFlipped] = useState(defaultFlipped);
  const flippable = Boolean(back);

  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const spring = { stiffness: 180, damping: 18, mass: 0.6 };
  const sx = useSpring(px, spring);
  const sy = useSpring(py, spring);
  const holo = useSpring(idleGlow, { stiffness: 120, damping: 20 });
  const scale = useSpring(1, spring);

  const rotateY = useTransform(sx, [0, 1], [-MAX_TILT, MAX_TILT]);
  const rotateX = useTransform(sy, [0, 1], [MAX_TILT, -MAX_TILT]);
  const mx = useTransform(sx, (v) => `${v * 100}%`);
  const my = useTransform(sy, (v) => `${v * 100}%`);

  const flip = useSpring(defaultFlipped ? 180 : 0, { stiffness: 140, damping: 18 });
  const frontOpacity = useTransform(flip, (a): number => (a < 90 ? 1 : 0));
  const backOpacity = useTransform(flip, (a): number => (a < 90 ? 0 : 1));

  const toggle = () => {
    if (!flippable) return;
    const next = flip.get() < 90 ? 180 : 0;
    if (reduceMotion) flip.jump(next);
    else flip.set(next);
    setFlipped(next === 180);
  };

  const track = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    px.set(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)));
    py.set(Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)));
    holo.set(1);
    scale.set(HOVER_SCALE);
  };

  const reset = () => {
    px.set(0.5);
    py.set(0.5);
    holo.set(idleGlow);
    scale.set(1);
  };

  return (
    <div
      className={cn('w-full max-w-[480px]', aspectClassName, className)}
      style={{ '--mm': '4.8px', perspective: 1200 } as CSSProperties}
      onPointerDown={track}
      onPointerMove={track}
      onPointerLeave={reset}
      onPointerCancel={reset}
    >
      <motion.button
        type="button"
        aria-label={flipped ? ariaLabelBack : ariaLabelFront}
        onClick={toggle}
        className={cn(
          'relative block h-full w-full touch-none select-none rounded-3xl outline-none',
          'focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-4 focus-visible:ring-offset-[#050510]',
          flippable ? 'cursor-pointer' : 'cursor-default',
        )}
        style={
          {
            rotateX: reduceMotion ? 0 : rotateX,
            rotateY: reduceMotion ? 0 : rotateY,
            scale: reduceMotion ? 1 : scale,
            transformStyle: 'preserve-3d',
            '--px': sx,
            '--py': sy,
            '--mx': mx,
            '--my': my,
            '--holo': holo,
            '--fx': Math.sqrt(Math.min(1, Math.max(0, intensity))),
          } as never
        }
      >
        <motion.span
          className="absolute inset-0 block [transform-style:preserve-3d]"
          style={{ rotateY: flip }}
        >
          <CardFace effect={effect} enableGlare={enableGlare} opacity={frontOpacity}>
            {front}
          </CardFace>
          {back && (
            <CardFace back effect={effect} enableGlare={enableGlare} opacity={backOpacity}>
              {back}
            </CardFace>
          )}
        </motion.span>
      </motion.button>
    </div>
  );
}

export default HoloCardSlot;
