import * as React from 'react';
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronUpIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * 21st.dev Slot #10 — Compare Slider (diceui · ID #20284)
 * Adapted for DevDNA's DNA Battle (/battle/:a/:b) & Evolution Year-vs-Year
 * comparison with zero extra dependencies, full keyboard accessibility,
 * external-store zero-re-render dragging, and a Bioluminescent plasma seam handle.
 */

const ROOT_NAME = 'CompareSlider';
const BEFORE_NAME = 'CompareSliderBefore';
const AFTER_NAME = 'CompareSliderAfter';
const LABEL_NAME = 'CompareSliderLabel';
const HANDLE_NAME = 'CompareSliderHandle';

const PAGE_KEYS = ['PageUp', 'PageDown'];
const ARROW_KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];

export type CompareInteraction = 'hover' | 'drag';
export type CompareOrientation = 'horizontal' | 'vertical';

interface DivProps extends React.ComponentProps<'div'> {
  asChild?: boolean;
}

type PossibleRef<T> = React.Ref<T> | undefined;

function setRef<T>(ref: PossibleRef<T>, value: T) {
  if (typeof ref === 'function') {
    return ref(value);
  }
  if (ref !== null && ref !== undefined) {
    (ref as React.MutableRefObject<T>).current = value;
  }
}

function useComposedRefs<T>(...refs: PossibleRef<T>[]): React.RefCallback<T> {
  return React.useCallback((node: T) => {
    const cleanups: Array<() => void> = [];
    for (const ref of refs) {
      const cleanup = setRef(ref, node);
      if (typeof cleanup === 'function') {
        cleanups.push(cleanup);
      }
    }
    if (cleanups.length > 0) {
      return () => {
        for (const fn of cleanups) fn();
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, refs);
}

function useAsRef<T>(value: T): React.MutableRefObject<T> {
  const ref = React.useRef(value);
  ref.current = value;
  return ref;
}

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? React.useLayoutEffect : React.useEffect;

function useLazyRef<T>(init: () => T): React.MutableRefObject<T> {
  const ref = React.useRef<T | null>(null);
  if (ref.current === null) {
    ref.current = init();
  }
  return ref as React.MutableRefObject<T>;
}

/** Lightweight zero-dependency substitute for Radix Slot when `asChild` is passed. */
function AsChildSlot({
  children,
  className,
  style,
  ref,
  ...rest
}: React.ComponentProps<'div'>) {
  if (!React.isValidElement<Record<string, unknown>>(children)) {
    return (
      <div ref={ref} className={className} style={style} {...rest}>
        {children}
      </div>
    );
  }

  const childProps = children.props;
  const mergedClassName = cn(
    className,
    typeof childProps.className === 'string' ? childProps.className : undefined,
  );
  const mergedStyle =
    style || childProps.style
      ? {
          ...style,
          ...(typeof childProps.style === 'object' && childProps.style !== null
            ? (childProps.style as React.CSSProperties)
            : {}),
        }
      : undefined;

  return React.cloneElement(children, {
    ...rest,
    ...childProps,
    className: mergedClassName,
    style: mergedStyle,
    ref,
  });
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

interface StoreState {
  value: number;
  isDragging: boolean;
}

interface Store {
  subscribe: (callback: () => void) => () => void;
  getState: () => StoreState;
  setState: <K extends keyof StoreState>(key: K, value: StoreState[K]) => void;
  notify: () => void;
}

const StoreContext = React.createContext<Store | null>(null);

function useStore<T>(
  selector: (state: StoreState) => T,
  ogStore?: Store | null,
): T {
  const contextStore = React.useContext(StoreContext);
  const store = ogStore ?? contextStore;

  if (!store) {
    throw new Error(`\`useStore\` must be used within \`${ROOT_NAME}\``);
  }

  const getSnapshot = React.useCallback(
    () => selector(store.getState()),
    [store, selector],
  );

  return React.useSyncExternalStore(store.subscribe, getSnapshot, getSnapshot);
}

interface CompareSliderContextValue {
  interaction: CompareInteraction;
  orientation: CompareOrientation;
}

const CompareSliderContext =
  React.createContext<CompareSliderContextValue | null>(null);

function useCompareSliderContext(consumerName: string) {
  const context = React.useContext(CompareSliderContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`${ROOT_NAME}\``);
  }
  return context;
}

export interface CompareSliderProps extends DivProps {
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  step?: number;
  interaction?: CompareInteraction;
  orientation?: CompareOrientation;
}

export function CompareSlider(props: CompareSliderProps) {
  const {
    value: valueProp,
    defaultValue = 50,
    onValueChange,
    step = 1,
    interaction = 'drag',
    orientation = 'horizontal',
    className,
    children,
    ref,
    onPointerMove: onPointerMoveProp,
    onPointerUp: onPointerUpProp,
    onPointerDown: onPointerDownProp,
    onKeyDown: onKeyDownProp,
    asChild,
    ...rootProps
  } = props;

  const stateRef = useLazyRef<StoreState>(() => ({
    value: clamp(valueProp ?? defaultValue, 0, 100),
    isDragging: false,
  }));
  const listenersRef = useLazyRef(() => new Set<() => void>());
  const onValueChangeRef = useAsRef(onValueChange);

  const store = React.useMemo<Store>(() => {
    const instance: Store = {
      subscribe: (cb) => {
        listenersRef.current.add(cb);
        return () => listenersRef.current.delete(cb);
      },
      getState: () => stateRef.current,
      setState: <K extends keyof StoreState>(key: K, val: StoreState[K]) => {
        if (Object.is(stateRef.current[key], val)) return;
        stateRef.current[key] = val;

        if (key === 'value') {
          onValueChangeRef.current?.(val as number);
        }

        instance.notify();
      },
      notify: () => {
        for (const cb of listenersRef.current) {
          cb();
        }
      },
    };
    return instance;
  }, [listenersRef, stateRef, onValueChangeRef]);

  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const composedRef = useComposedRefs(ref, rootRef);
  const isDraggingRef = React.useRef(false);

  const propsRef = useAsRef({
    onPointerMove: onPointerMoveProp,
    onPointerUp: onPointerUpProp,
    onPointerDown: onPointerDownProp,
    onKeyDown: onKeyDownProp,
    interaction,
    orientation,
    step,
  });

  const value = useStore((state) => state.value, store);

  useIsomorphicLayoutEffect(() => {
    if (valueProp !== undefined) {
      store.setState('value', clamp(valueProp, 0, 100));
    }
  }, [valueProp, store]);

  const updateValueFromPointer = React.useCallback(
    (clientX: number, clientY: number) => {
      if (!rootRef.current) return;
      const rootRect = rootRef.current.getBoundingClientRect();
      const isVertical = propsRef.current.orientation === 'vertical';
      const position = isVertical
        ? clientY - rootRect.top
        : clientX - rootRect.left;
      const size = isVertical ? rootRect.height : rootRect.width;
      if (size <= 0) return;
      const percentage = clamp((position / size) * 100, 0, 100);
      store.setState('value', percentage);
    },
    [propsRef, store],
  );

  const onPointerMove = React.useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (!isDraggingRef.current && propsRef.current.interaction === 'drag') {
        return;
      }
      propsRef.current.onPointerMove?.(event);
      if (event.defaultPrevented) return;
      updateValueFromPointer(event.clientX, event.clientY);
    },
    [propsRef, updateValueFromPointer],
  );

  const onPointerDown = React.useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (propsRef.current.interaction !== 'drag') return;

      propsRef.current.onPointerDown?.(event);
      if (event.defaultPrevented) return;

      event.currentTarget.setPointerCapture(event.pointerId);
      isDraggingRef.current = true;
      store.setState('isDragging', true);
      updateValueFromPointer(event.clientX, event.clientY);
    },
    [store, propsRef, updateValueFromPointer],
  );

  const onPointerUp = React.useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (propsRef.current.interaction !== 'drag') return;

      propsRef.current.onPointerUp?.(event);
      if (event.defaultPrevented) return;

      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
      isDraggingRef.current = false;
      store.setState('isDragging', false);
    },
    [store, propsRef],
  );

  const onKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      propsRef.current.onKeyDown?.(event);
      if (event.defaultPrevented) return;

      const currentValue = store.getState().value;
      const isVertical = propsRef.current.orientation === 'vertical';

      if (event.key === 'Home') {
        event.preventDefault();
        store.setState('value', 0);
      } else if (event.key === 'End') {
        event.preventDefault();
        store.setState('value', 100);
      } else if (PAGE_KEYS.concat(ARROW_KEYS).includes(event.key)) {
        event.preventDefault();

        const isPageKey = PAGE_KEYS.includes(event.key);
        const isSkipKey =
          isPageKey || (event.shiftKey && ARROW_KEYS.includes(event.key));
        const multiplier = isSkipKey ? 10 : 1;

        let direction = 0;
        if (isVertical) {
          const isDecreaseKey = ['ArrowUp', 'PageUp'].includes(event.key);
          direction = isDecreaseKey ? -1 : 1;
        } else {
          const isDecreaseKey = ['ArrowLeft', 'PageUp'].includes(event.key);
          direction = isDecreaseKey ? -1 : 1;
        }

        const stepInDirection = propsRef.current.step * multiplier * direction;
        const newValue = clamp(currentValue + stepInDirection, 0, 100);
        store.setState('value', newValue);
      }
    },
    [store, propsRef],
  );

  const contextValue = React.useMemo<CompareSliderContextValue>(
    () => ({
      interaction,
      orientation,
    }),
    [interaction, orientation],
  );

  const RootPrimitive = asChild ? AsChildSlot : 'div';

  return (
    <StoreContext.Provider value={store}>
      <CompareSliderContext.Provider value={contextValue}>
        <RootPrimitive
          role="slider"
          aria-orientation={orientation}
          aria-valuemax={100}
          aria-valuemin={0}
          aria-valuenow={Math.round(value)}
          data-slot="compare-slider"
          data-21st-slot="BattleCompareSlot"
          data-21st-id="20284"
          data-orientation={orientation}
          {...rootProps}
          ref={composedRef}
          tabIndex={0}
          className={cn(
            'relative isolate touch-none select-none overflow-hidden outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-cyan-400/70',
            orientation === 'horizontal' ? 'w-full' : 'h-full',
            className,
          )}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onKeyDown={onKeyDown}
        >
          {children}
        </RootPrimitive>
      </CompareSliderContext.Provider>
    </StoreContext.Provider>
  );
}

export interface CompareSliderBeforeProps extends DivProps {
  label?: string;
}

export function CompareSliderBefore(props: CompareSliderBeforeProps) {
  const { className, children, style, label, asChild, ref, ...beforeProps } =
    props;

  const value = useStore((state) => state.value);
  const { orientation } = useCompareSliderContext(BEFORE_NAME);

  const labelId = React.useId();

  const isVertical = orientation === 'vertical';
  const clipPath = isVertical
    ? `inset(${value}% 0 0 0)`
    : `inset(0 0 0 ${value}%)`;

  const BeforePrimitive = asChild ? AsChildSlot : 'div';

  return (
    <BeforePrimitive
      role="region"
      aria-labelledby={label ? labelId : undefined}
      data-slot="compare-slider-before"
      data-orientation={orientation}
      {...beforeProps}
      ref={ref}
      className={cn('absolute inset-0 h-full w-full', className)}
      style={{
        clipPath,
        ...style,
      }}
    >
      {children}
      {label && (
        <CompareSliderLabel id={labelId} side="before">
          {label}
        </CompareSliderLabel>
      )}
    </BeforePrimitive>
  );
}

export interface CompareSliderAfterProps extends DivProps {
  label?: string;
}

export function CompareSliderAfter(props: CompareSliderAfterProps) {
  const { className, children, style, label, asChild, ref, ...afterProps } =
    props;

  const value = useStore((state) => state.value);
  const { orientation } = useCompareSliderContext(AFTER_NAME);

  const labelId = React.useId();

  const isVertical = orientation === 'vertical';
  const clipPath = isVertical
    ? `inset(0 0 ${100 - value}% 0)`
    : `inset(0 ${100 - value}% 0 0)`;

  const AfterPrimitive = asChild ? AsChildSlot : 'div';

  return (
    <AfterPrimitive
      role="region"
      aria-labelledby={label ? labelId : undefined}
      data-slot="compare-slider-after"
      data-orientation={orientation}
      {...afterProps}
      ref={ref}
      className={cn('absolute inset-0 h-full w-full', className)}
      style={{
        clipPath,
        ...style,
      }}
    >
      {children}
      {label && (
        <CompareSliderLabel id={labelId} side="after">
          {label}
        </CompareSliderLabel>
      )}
    </AfterPrimitive>
  );
}

export interface CompareSliderHandleProps extends DivProps {
  /** 'plasma' renders DevDNA's glowing cyan/violet battle seam; 'minimal' renders a clean studio rail. */
  variant?: 'plasma' | 'minimal';
  /** Optional center badge text inside the handle (e.g. "VS"). */
  badgeText?: string;
}

export function CompareSliderHandle(props: CompareSliderHandleProps) {
  const {
    className,
    children,
    style,
    asChild,
    ref,
    variant = 'plasma',
    badgeText,
    ...handleProps
  } = props;

  const value = useStore((state) => state.value);
  const isDragging = useStore((state) => state.isDragging);
  const { interaction, orientation } = useCompareSliderContext(HANDLE_NAME);

  const isVertical = orientation === 'vertical';
  const HandlePrimitive = asChild ? AsChildSlot : 'div';

  return (
    <HandlePrimitive
      role="presentation"
      aria-hidden="true"
      data-slot="compare-slider-handle"
      data-orientation={orientation}
      data-dragging={isDragging ? '' : undefined}
      {...handleProps}
      ref={ref}
      className={cn(
        'absolute z-30 flex items-center justify-center',
        isVertical
          ? 'left-0 h-11 w-full -translate-y-1/2'
          : 'top-0 h-full w-11 -translate-x-1/2',
        interaction === 'drag' && 'cursor-grab active:cursor-grabbing',
        className,
      )}
      style={{
        [isVertical ? 'top' : 'left']: `${value}%`,
        ...style,
      }}
    >
      {children ?? (
        <>
          <div
            className={cn(
              'absolute',
              variant === 'plasma'
                ? isVertical
                  ? 'top-1/2 h-[2px] w-full -translate-y-1/2 bg-gradient-to-r from-cyan-400 via-violet-400 to-fuchsia-400 shadow-[0_0_16px_rgba(34,211,238,0.85)]'
                  : 'left-1/2 h-full w-[2px] -translate-x-1/2 bg-gradient-to-b from-cyan-400 via-violet-400 to-fuchsia-400 shadow-[0_0_16px_rgba(34,211,238,0.85)]'
                : isVertical
                  ? 'top-1/2 h-1 w-full -translate-y-1/2 bg-white/80'
                  : 'left-1/2 h-full w-1 -translate-x-1/2 bg-white/80',
            )}
          />
          {interaction === 'drag' && (
            <div
              className={cn(
                'z-30 flex aspect-square size-11 shrink-0 items-center justify-center rounded-full border transition-transform duration-150',
                isDragging && 'scale-110',
                variant === 'plasma'
                  ? 'border-cyan-300/60 bg-[#0B0D1A]/95 text-cyan-200 shadow-[0_0_24px_rgba(34,211,238,0.45),inset_0_0_12px_rgba(139,92,246,0.35)] backdrop-blur-md'
                  : 'border-white/25 bg-[#0B0D18]/90 text-slate-200 shadow-lg',
              )}
            >
              {badgeText ? (
                <span className="font-display text-[11px] font-bold tracking-wider text-cyan-100">
                  {badgeText}
                </span>
              ) : isVertical ? (
                <div className="flex flex-col items-center [&_svg]:size-3.5 [&_svg]:stroke-[2.5]">
                  <ChevronUpIcon />
                  <ChevronDownIcon />
                </div>
              ) : (
                <div className="flex items-center [&_svg]:size-3.5 [&_svg]:stroke-[2.5]">
                  <ChevronLeftIcon />
                  <ChevronRightIcon />
                </div>
              )}
            </div>
          )}
        </>
      )}
    </HandlePrimitive>
  );
}

export interface CompareSliderLabelProps extends DivProps {
  /** 'after' sits in the left/top revealed region (0..value%); 'before' sits in the right/bottom region (value..100%). */
  side?: 'before' | 'after';
}

export function CompareSliderLabel(props: CompareSliderLabelProps) {
  const { className, children, side = 'after', asChild, ref, ...labelProps } =
    props;

  const { orientation } = useCompareSliderContext(LABEL_NAME);
  const isVertical = orientation === 'vertical';
  const LabelPrimitive = asChild ? AsChildSlot : 'div';

  return (
    <LabelPrimitive
      ref={ref}
      data-slot="compare-slider-label"
      className={cn(
        'pointer-events-none absolute z-20 rounded-full border border-white/15 bg-[#080A14]/80 px-3 py-1 font-mono-tabular text-xs font-medium text-slate-100 shadow-md backdrop-blur-md',
        isVertical
          ? side === 'after'
            ? 'top-3 left-3'
            : 'bottom-3 left-3'
          : side === 'after'
            ? 'top-3 left-3'
            : 'top-3 right-3',
        className,
      )}
      {...labelProps}
    >
      {children}
    </LabelPrimitive>
  );
}

export interface BattleCompareSlotProps {
  leftContent: React.ReactNode;
  rightContent: React.ReactNode;
  leftLabel?: string;
  rightLabel?: string;
  defaultValue?: number;
  value?: number;
  onValueChange?: (value: number) => void;
  orientation?: CompareOrientation;
  interaction?: CompareInteraction;
  handleVariant?: 'plasma' | 'minimal';
  /** Optional text inside the draggable handle orb (e.g. "VS"). */
  handleBadge?: string;
  ariaLabel?: string;
  className?: string;
}

/**
 * High-level DevDNA wrapper over CompareSlider:
 * `leftContent` occupies the left/top revealed slice (0%..value%) and
 * `rightContent` occupies the right/bottom slice (value%..100%).
 */
export function BattleCompareSlot({
  leftContent,
  rightContent,
  leftLabel,
  rightLabel,
  defaultValue = 50,
  value,
  onValueChange,
  orientation = 'horizontal',
  interaction = 'drag',
  handleVariant = 'plasma',
  handleBadge = 'VS',
  ariaLabel = 'Compare two developer genomes',
  className,
}: BattleCompareSlotProps) {
  return (
    <CompareSlider
      aria-label={ariaLabel}
      defaultValue={defaultValue}
      value={value}
      onValueChange={onValueChange}
      orientation={orientation}
      interaction={interaction}
      className={cn(
        'h-[420px] w-full rounded-2xl border border-white/10 bg-[#080914] shadow-[0_20px_60px_rgba(3,5,15,0.65)]',
        className,
      )}
    >
      <CompareSliderBefore label={rightLabel}>
        {rightContent}
      </CompareSliderBefore>
      <CompareSliderAfter label={leftLabel}>
        {leftContent}
      </CompareSliderAfter>
      <CompareSliderHandle variant={handleVariant} badgeText={handleBadge} />
    </CompareSlider>
  );
}

export default BattleCompareSlot;
