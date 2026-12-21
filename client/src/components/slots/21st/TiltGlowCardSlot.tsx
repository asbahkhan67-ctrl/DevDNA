import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ElementType,
  type FocusEvent,
  type HTMLAttributes,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { cn } from '@/lib/utils';

export interface TiltGlowCardSlotProps
  extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  title?: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  badge?: ReactNode;
  footer?: ReactNode;
  children?: ReactNode;
  as?: 'article' | 'section' | 'div' | 'aside';
  headingLevel?: 2 | 3 | 4;
  layout?: 'stack' | 'split';
  padding?: 'sm' | 'md' | 'lg';
  contentClassName?: string;
  /** Maximum lean angle in degrees. Default 6 for subtle DevDNA lab tactility. */
  maxTilt?: number;
  perspective?: number;
  scale?: number;
  glowSize?: number;
  glowColor?: string;
  accentColor?: string;
  disableTilt?: boolean;
  disableGlow?: boolean;
}

const PADDING: Record<NonNullable<TiltGlowCardSlotProps['padding']>, string> = {
  sm: 'p-4 sm:p-5',
  md: 'p-5 sm:p-6',
  lg: 'p-7 sm:p-8',
};

const TILT_EASING = 0.14;
const GLOW_EASING = 0.22;

const mix = (color: string, percent: number) =>
  `color-mix(in srgb, ${color} ${percent}%, transparent)`;

function usePrefersReducedMotion(): boolean {
  const [reduce, setReduce] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReduce(e.matches);
    setReduce(query.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  return reduce;
}

/**
 * Refined DevDNA Elevated Surface Card (adapted from 21st.dev TiltGlowCardSlot ID: 44838).
 * Replaces aggressive 3D rocking and over-bright cursor flashlights with crisp micro-elevation,
 * whisper-soft top-edge specular polish, and subtle accent border illumination.
 */
export const TiltGlowCardSlot = forwardRef<HTMLElement, TiltGlowCardSlotProps>(
  function TiltGlowCardSlot(
    {
      title,
      subtitle,
      icon,
      badge,
      footer,
      children,
      as = 'article',
      headingLevel = 3,
      layout = 'stack',
      padding = 'md',
      className,
      contentClassName,
      maxTilt = 2,
      perspective = 1200,
      scale = 1.004,
      glowSize = 240,
      glowColor = '#38BDF8',
      accentColor = '#38BDF8',
      disableTilt = true,
      disableGlow = true,
      style,
      onFocus,
      onBlur,
      ...rest
    },
    forwardedRef,
  ) {
    const [active, setActive] = useState(false);
    const [focused, setFocused] = useState(false);

    const wrapperRef = useRef<HTMLDivElement>(null);
    const cardRef = useRef<HTMLElement | null>(null);
    const titleId = useId();
    const reduceMotion = usePrefersReducedMotion();
    const reduceRef = useRef(reduceMotion);

    const motionState = useRef({
      rx: 0,
      ry: 0,
      scale: 1,
      mx: 0,
      my: 0,
      targetRx: 0,
      targetRy: 0,
      targetScale: 1,
      targetMx: 0,
      targetMy: 0,
      hover: false,
      frame: 0,
    });

    useEffect(() => {
      reduceRef.current = reduceMotion;
    }, [reduceMotion]);

    const setCardRef = useCallback(
      (node: HTMLElement | null) => {
        cardRef.current = node;
        if (typeof forwardedRef === 'function') forwardedRef(node);
        else if (forwardedRef) forwardedRef.current = node;
      },
      [forwardedRef],
    );

    const tick = useCallback(() => {
      const card = cardRef.current;
      const m = motionState.current;
      if (!card) {
        m.frame = 0;
        return;
      }

      const snap = reduceRef.current;
      const tiltK = snap ? 1 : TILT_EASING;
      const glowK = snap ? 1 : GLOW_EASING;

      m.rx += (m.targetRx - m.rx) * tiltK;
      m.ry += (m.targetRy - m.ry) * tiltK;
      m.scale += (m.targetScale - m.scale) * tiltK;
      m.mx += (m.targetMx - m.mx) * glowK;
      m.my += (m.targetMy - m.my) * glowK;

      card.style.setProperty('--rx', m.rx.toFixed(3));
      card.style.setProperty('--ry', m.ry.toFixed(3));
      card.style.setProperty('--s', m.scale.toFixed(4));
      card.style.setProperty('--mx', m.mx.toFixed(2));
      card.style.setProperty('--my', m.my.toFixed(2));

      const settled =
        Math.abs(m.targetRx - m.rx) < 0.01 &&
        Math.abs(m.targetRy - m.ry) < 0.01 &&
        Math.abs(m.targetScale - m.scale) < 0.0005 &&
        Math.abs(m.targetMx - m.mx) < 0.1 &&
        Math.abs(m.targetMy - m.my) < 0.1;

      m.frame = settled && !m.hover ? 0 : requestAnimationFrame(tick);
    }, []);

    const start = useCallback(() => {
      if (!motionState.current.frame) {
        motionState.current.frame = requestAnimationFrame(tick);
      }
    }, [tick]);

    useEffect(() => {
      const m = motionState.current;
      return () => cancelAnimationFrame(m.frame);
    }, []);

    const canTilt = (e: ReactPointerEvent<HTMLDivElement>) =>
      !disableTilt && !reduceRef.current && e.pointerType !== 'touch';

    const aim = (e: ReactPointerEvent<HTMLDivElement>) => {
      const rect = wrapperRef.current?.getBoundingClientRect();
      if (!rect || rect.width === 0 || rect.height === 0) return;

      const m = motionState.current;
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      m.targetMx = x;
      m.targetMy = y;

      if (canTilt(e)) {
        m.targetRy = (x / rect.width - 0.5) * 2 * maxTilt;
        m.targetRx = -(y / rect.height - 0.5) * 2 * maxTilt;
        m.targetScale = scale;
      }
      start();
    };

    const handlePointerEnter = (e: ReactPointerEvent<HTMLDivElement>) => {
      const rect = wrapperRef.current?.getBoundingClientRect();
      const m = motionState.current;
      m.hover = true;
      if (rect) {
        m.mx = m.targetMx = e.clientX - rect.left;
        m.my = m.targetMy = e.clientY - rect.top;
      }
      setActive(true);
      aim(e);
    };

    const handlePointerLeave = () => {
      const m = motionState.current;
      m.hover = false;
      m.targetRx = 0;
      m.targetRy = 0;
      m.targetScale = 1;
      setActive(false);
      start();
    };

    const handleFocus = (e: FocusEvent<HTMLElement>) => {
      onFocus?.(e);
      const rect = wrapperRef.current?.getBoundingClientRect();
      const m = motionState.current;
      if (rect && !m.hover) {
        m.targetMx = rect.width / 2;
        m.targetMy = rect.height * 0.3;
        m.mx = m.targetMx;
        m.my = m.targetMy;
        start();
      }
      setFocused(true);
    };

    const handleBlur = (e: FocusEvent<HTMLElement>) => {
      onBlur?.(e);
      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
        setFocused(false);
      }
    };

    const glowVisible = !disableGlow && (active || focused);
    const tiltActive = active && !disableTilt && !reduceMotion;
    const isElevated = active || focused;
    const Tag = as as ElementType;
    const Heading = `h${headingLevel}` as ElementType;
    const hasHeader = Boolean(title || subtitle || icon || badge);
    const split = layout === 'split';

    const lift = (px: number): CSSProperties => ({
      transform: tiltActive ? `translateZ(${Math.min(px, 10)}px)` : 'none',
      transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
    });

    const spotlight = accentColor
      ? `radial-gradient(circle at 50% 50%, ${mix(accentColor, 7)}, transparent 65%)`
      : `radial-gradient(circle, ${mix(glowColor, 7)}, transparent 68%)`;

    const edgeLight = accentColor
      ? `radial-gradient(circle at 50% 50%, ${mix(accentColor, 42)}, transparent 70%)`
      : `radial-gradient(circle, ${mix(glowColor, 42)}, transparent 70%)`;

    const followCursor =
      'translate3d(calc(var(--mx, 0) * 1px - 50%), calc(var(--my, 0) * 1px - 50%), 0)';

    const borderTint = accentColor || glowColor;
    const cardStyle: CSSProperties = {
      transform: tiltActive
        ? `perspective(${perspective}px) rotateX(calc(var(--rx, 0) * 1deg)) rotateY(calc(var(--ry, 0) * 1deg)) scale3d(var(--s, 1), var(--s, 1), 1)`
        : isElevated && !reduceMotion
          ? 'translate3d(0, -2px, 0)'
          : 'translate3d(0, 0, 0)',
      borderColor: isElevated ? mix(borderTint, 34) : undefined,
      boxShadow: isElevated
        ? `0 16px 36px -14px rgba(2, 6, 23, 0.78), 0 0 0 1px ${mix(borderTint, 12)}, inset 0 1px 0 0 rgba(255, 255, 255, 0.1)`
        : '0 10px 26px -14px rgba(2, 6, 23, 0.62), inset 0 1px 0 0 rgba(255, 255, 255, 0.06)',
      ...style,
    };

    return (
      <div
        ref={wrapperRef}
        onPointerEnter={handlePointerEnter}
        onPointerMove={aim}
        onPointerLeave={handlePointerLeave}
        onPointerCancel={handlePointerLeave}
        className={cn('relative', className)}
      >
        <Tag
          ref={setCardRef}
          aria-labelledby={title ? titleId : undefined}
          {...rest}
          onFocus={handleFocus}
          onBlur={handleBlur}
          style={cardStyle}
          className={cn(
            'relative isolate h-full w-full rounded-2xl border border-sky-200/[0.15] text-[#F1F5F9] outline-none transition-[transform,border-color,box-shadow] duration-200 ease-out',
            tiltActive && '[transform-style:preserve-3d] [will-change:transform]',
          )}
        >
          {/* Crisp elevated midnight-slate surface with subtle top sheen */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit] bg-[#0F182B]/92 backdrop-blur-xl"
          >
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/18 to-transparent" />
            <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-white/[0.035] to-transparent" />
            {!disableGlow && (
              <div
                className="absolute left-0 top-0 rounded-full transition-opacity duration-300 ease-out"
                style={{
                  width: glowSize,
                  height: glowSize,
                  opacity: glowVisible ? 1 : 0,
                  transform: followCursor,
                  background: spotlight,
                }}
              />
            )}
          </div>

          {/* Optional restrained border sheen */}
          {!disableGlow && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-px overflow-hidden rounded-[inherit] p-px transition-opacity duration-300 ease-out"
              style={{
                opacity: glowVisible ? 1 : 0,
                WebkitMask:
                  'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
                WebkitMaskComposite: 'xor',
                mask: 'linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)',
              }}
            >
              <span
                className="absolute left-0 top-0 block rounded-full"
                style={{
                  width: glowSize * 0.75,
                  height: glowSize * 0.75,
                  transform: followCursor,
                  background: edgeLight,
                }}
              />
            </span>
          )}

          {/* Content layers */}
          <div
            className={cn(
              'relative flex h-full flex-col',
              tiltActive && '[transform-style:preserve-3d]',
              PADDING[padding],
            )}
          >
            <div
              className={cn(
                'flex-1',
                split
                  ? 'grid gap-6 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:items-start md:gap-8'
                  : 'flex flex-col gap-4',
              )}
            >
              {hasHeader && (
                <header className="min-w-0" style={lift(10)}>
                  {(icon || badge) && (
                    <div className="mb-3.5 flex items-start justify-between gap-3">
                      {icon ? (
                        <span
                          aria-hidden="true"
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-200/15 bg-[#162238] text-sky-300"
                        >
                          {icon}
                        </span>
                      ) : (
                        <span />
                      )}
                      {badge && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/30 bg-sky-500/15 px-2.5 py-1 font-mono-tabular text-[11px] font-medium text-sky-200">
                          {badge}
                        </span>
                      )}
                    </div>
                  )}
                  {title && (
                    <Heading
                      id={titleId}
                      className="font-display text-lg font-semibold tracking-tight text-[#F8FAFC]"
                    >
                      {title}
                    </Heading>
                  )}
                  {subtitle && (
                    <p className="mt-1.5 text-sm leading-relaxed text-[#CBD5E1]">
                      {subtitle}
                    </p>
                  )}
                </header>
              )}

              {children && (
                <div className={cn('min-w-0', contentClassName)} style={lift(6)}>
                  {children}
                </div>
              )}
            </div>

            {footer && (
              <footer
                className="mt-5 border-t border-sky-200/[0.1] pt-4"
                style={lift(8)}
              >
                {footer}
              </footer>
            )}
          </div>
        </Tag>
      </div>
    );
  },
);

export default TiltGlowCardSlot;
