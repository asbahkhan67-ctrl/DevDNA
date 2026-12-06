import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { MouseEvent, ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';

/**
 * 21st.dev Slot #11 — Floating Glassmorphic Navbar with Morphing Pill Indicator
 * (themeocean · ID #45733)
 * Adapted for DevDNA's Bioluminescent Genome Lab dark theme using `motion/react`
 * with shared-layout morphing pill indicator, SPA router link support, optional
 * section scroll tracking, mobile glass drawer, and reduced-motion support.
 */

export interface FloatingNavItem {
  label: string;
  href: string;
}

export interface FloatingNavbarSlotProps {
  brandName?: string;
  /** Shown before the brand name. Without it, the first letter of the name is used. */
  brandIcon?: ReactNode;
  navItems: FloatingNavItem[];
  ctaLabel?: string;
  onCtaClick?: () => void;
  /** Optional extra slot right before the CTA button (e.g. user avatar / theme pill). */
  trailingSlot?: ReactNode;
  /** Where the brand links to. Default "/". */
  brandHref?: string;
  /** Marks a link as the current page. Leave it out and the navbar tracks state internally. */
  activeHref?: string;
  /** Initial active href when uncontrolled. Defaults to the first nav item. */
  defaultActiveHref?: string;
  /** Called when a nav item or the brand link is clicked (integrates cleanly with React Router). */
  onNavigate?: (href: string) => void;
  /** For hash links like "#features": highlight the link whose section is on screen as you scroll. */
  trackSections?: boolean;
  /** How the navbar sits on the page. Default "fixed". */
  position?: 'fixed' | 'sticky' | 'absolute' | 'static';
  className?: string;
}

interface NavLinksProps {
  items: FloatingNavItem[];
  active: string;
  hovered: string | null;
  layoutId: string;
  vertical?: boolean;
  reduceMotion: boolean;
  onHover: (href: string | null) => void;
  onSelect: (href: string, event: MouseEvent<HTMLAnchorElement>) => void;
}

const POSITION: Record<NonNullable<FloatingNavbarSlotProps['position']>, string> = {
  fixed: 'fixed inset-x-0 top-3 sm:top-4',
  sticky: 'sticky top-3 sm:top-4',
  absolute: 'absolute inset-x-0 top-3 sm:top-4',
  static: 'relative mt-3',
};

const SPRING = { type: 'spring', stiffness: 420, damping: 34, mass: 0.8 } as const;

function isPlainLeftClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  return (
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

function NavLinks({
  items,
  active,
  hovered,
  layoutId,
  vertical = false,
  reduceMotion,
  onHover,
  onSelect,
}: NavLinksProps) {
  const highlighted = hovered ?? active;

  return (
    <ul
      role="list"
      className={cn('flex', vertical ? 'flex-col gap-1' : 'items-center gap-1')}
    >
      {items.map((item) => {
        const isActive = item.href === active;
        const isHighlighted = item.href === highlighted;

        return (
          <li key={item.href}>
            <a
              href={item.href}
              aria-current={isActive ? 'page' : undefined}
              onClick={(event) => onSelect(item.href, event)}
              onPointerEnter={(e) => e.pointerType === 'mouse' && onHover(item.href)}
              onPointerLeave={() => onHover(null)}
              onFocus={() => onHover(item.href)}
              onBlur={() => onHover(null)}
              className={cn(
                'relative isolate flex items-center rounded-full px-4 py-2 text-sm font-medium outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-cyan-400/70',
                vertical && 'py-3',
                isHighlighted ? 'text-slate-100' : 'text-slate-400 hover:text-slate-200',
              )}
            >
              {isHighlighted && (
                <motion.span
                  layoutId={layoutId}
                  aria-hidden="true"
                  transition={reduceMotion ? { duration: 0 } : SPRING}
                  className="absolute inset-0 -z-10 rounded-full bg-white/[0.09] ring-1 ring-white/10"
                />
              )}
              {item.label}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="ml-2 h-1.5 w-1.5 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.9)]"
                />
              )}
            </a>
          </li>
        );
      })}
    </ul>
  );
}

export function FloatingNavbarSlot({
  brandName = 'DevDNA',
  brandIcon,
  navItems,
  ctaLabel = 'Analyze GitHub',
  onCtaClick,
  trailingSlot,
  brandHref = '/',
  activeHref,
  defaultActiveHref,
  onNavigate,
  trackSections = false,
  position = 'fixed',
  className,
}: FloatingNavbarSlotProps) {
  const [internalActive, setInternalActive] = useState(
    defaultActiveHref ?? navItems[0]?.href ?? '',
  );
  const [hovered, setHovered] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const desktopId = useId();
  const mobileId = useId();
  const panelId = useId();

  const reduceMotion = useReducedMotion() ?? false;
  const active = activeHref ?? internalActive;

  const handleSelect = useCallback(
    (href: string, event: MouseEvent<HTMLAnchorElement>) => {
      if (onNavigate && href.startsWith('/') && isPlainLeftClick(event)) {
        event.preventDefault();
      }
      setInternalActive(href);
      setOpen(false);
      onNavigate?.(href);
    },
    [onNavigate],
  );

  const handleBrandClick = useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      if (onNavigate && brandHref.startsWith('/') && isPlainLeftClick(event)) {
        event.preventDefault();
        setOpen(false);
        onNavigate(brandHref);
      }
    },
    [brandHref, onNavigate],
  );

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!trackSections) return;

    const sections = navItems
      .map((item) => item.href)
      .filter((href) => href.startsWith('#') && href.length > 1)
      .map((href) => document.getElementById(href.slice(1)))
      .filter((el): el is HTMLElement => el !== null);
    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const inView = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (inView) setInternalActive(`#${inView.target.id}`);
      },
      { rootMargin: '-35% 0px -55% 0px', threshold: [0, 0.25, 0.5, 1] },
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [trackSections, navItems]);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const wide = window.matchMedia('(min-width: 768px)');
    const onResize = (e: MediaQueryListEvent) => e.matches && setOpen(false);

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    wide.addEventListener('change', onResize);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
      wide.removeEventListener('change', onResize);
    };
  }, [open]);

  const ctaClasses =
    'inline-flex h-9 items-center justify-center rounded-full bg-gradient-to-r from-sky-400 via-blue-500 to-sky-400 px-4 text-sm font-semibold text-[#030712] shadow-[0_0_20px_rgba(56,189,248,0.3)] outline-none transition-all duration-200 hover:brightness-110 focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#030712] active:scale-[0.97]';

  return (
    <header
      data-21st-slot="FloatingNavbarSlot"
      data-21st-id="45733"
      className={cn(
        'pointer-events-none z-50 flex justify-center px-3',
        POSITION[position],
        className,
      )}
    >
      <motion.div
        ref={rootRef}
        initial={reduceMotion ? false : { y: -24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={
          reduceMotion
            ? { duration: 0 }
            : { type: 'spring', stiffness: 260, damping: 26, delay: 0.06 }
        }
        className="pointer-events-auto relative w-full max-w-md md:w-auto md:max-w-none"
      >
        <nav
          aria-label="Main"
          className={cn(
            'relative flex items-center justify-between gap-2 rounded-full border border-white/10 px-2 py-2 backdrop-blur-xl backdrop-saturate-150 transition-[background-color,box-shadow,border-color] duration-300 md:gap-4',
            scrolled
              ? 'border-white/15 bg-[#090B18]/92 shadow-[0_18px_45px_rgba(2,4,14,0.75)]'
              : 'bg-[#090B18]/78 shadow-[0_12px_32px_rgba(2,4,14,0.5)]',
          )}
        >
          {/* Specular top rim light */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/35 to-transparent"
          />

          {/* Brand */}
          <a
            href={brandHref}
            onClick={handleBrandClick}
            className="flex items-center gap-2.5 rounded-full py-1 pl-1 pr-3 font-display text-sm font-semibold tracking-tight text-slate-100 outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-cyan-400/70"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-violet-500 text-[#060814] shadow-[0_0_16px_rgba(34,211,238,0.35)]">
              {brandIcon ?? (
                <span aria-hidden="true" className="font-bold">
                  {brandName.charAt(0).toUpperCase()}
                </span>
              )}
            </span>
            <span>{brandName}</span>
          </a>

          {/* Desktop nav links */}
          <div className="hidden md:block">
            <NavLinks
              items={navItems}
              active={active}
              hovered={hovered}
              layoutId={`nav-pill-${desktopId}`}
              reduceMotion={reduceMotion}
              onHover={setHovered}
              onSelect={handleSelect}
            />
          </div>

          {/* Desktop trailing slot & CTA */}
          <div className="hidden items-center gap-2 md:flex">
            {trailingSlot}
            {onCtaClick && ctaLabel && (
              <button type="button" onClick={onCtaClick} className={ctaClasses}>
                {ctaLabel}
              </button>
            )}
          </div>

          {/* Mobile menu toggle */}
          <button
            ref={toggleRef}
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls={panelId}
            aria-label={open ? 'Close menu' : 'Open menu'}
            className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-100 outline-none transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-cyan-400/70 md:hidden"
          >
            <span aria-hidden="true" className="relative block h-3.5 w-5">
              <span
                className={cn(
                  'absolute left-0 block h-0.5 w-5 rounded-full bg-current transition-all duration-300 motion-reduce:transition-none',
                  open ? 'top-1.5 rotate-45' : 'top-0',
                )}
              />
              <span
                className={cn(
                  'absolute left-0 top-1.5 block h-0.5 w-5 rounded-full bg-current transition-all duration-200 motion-reduce:transition-none',
                  open ? 'scale-x-0 opacity-0' : 'opacity-100',
                )}
              />
              <span
                className={cn(
                  'absolute left-0 block h-0.5 w-5 rounded-full bg-current transition-all duration-300 motion-reduce:transition-none',
                  open ? 'top-1.5 -rotate-45' : 'top-3',
                )}
              />
            </span>
          </button>
        </nav>

        {/* Mobile drawer */}
        <AnimatePresence>
          {open && (
            <motion.div
              id={panelId}
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.97 }}
              transition={reduceMotion ? { duration: 0.1 } : SPRING}
              style={{ transformOrigin: 'top center' }}
              className="absolute inset-x-0 top-full mt-2 rounded-3xl border border-white/12 bg-[#090B18]/95 p-2 shadow-[0_24px_60px_rgba(2,4,14,0.85)] backdrop-blur-xl backdrop-saturate-150 md:hidden"
            >
              <NavLinks
                items={navItems}
                active={active}
                hovered={hovered}
                layoutId={`nav-pill-${mobileId}`}
                vertical
                reduceMotion={reduceMotion}
                onHover={setHovered}
                onSelect={handleSelect}
              />

              {(trailingSlot || (onCtaClick && ctaLabel)) && (
                <div className="mt-2 flex flex-col gap-2 border-t border-white/10 p-1 pt-3">
                  {trailingSlot}
                  {onCtaClick && ctaLabel && (
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        onCtaClick();
                      }}
                      className={cn(ctaClasses, 'h-11 w-full')}
                    >
                      {ctaLabel}
                    </button>
                  )}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </header>
  );
}

export { FloatingNavbarSlot as FloatingNavbar };
export default FloatingNavbarSlot;
