import { useEffect, useRef, type RefObject } from 'react';

export interface DnaCursorConfig {
  color1?: string;
  color2?: string;
  amplitude?: number;
  speed?: number;
  pointerAnim?: boolean;
  pointerScale?: number;
  clickAnim?: boolean;
  clickAmpBoost?: number;
}

export interface DnaCursorSlotProps {
  containerRef: RefObject<HTMLElement | null>;
  config?: DnaCursorConfig;
  enabled?: boolean;
}

const checkPointer = (cx: number, cy: number): boolean =>
  document.elementsFromPoint(cx, cy).some(
    (el) =>
      ['BUTTON', 'INPUT', 'A', 'LABEL'].includes(el.tagName) ||
      el.getAttribute('role') === 'button' ||
      el.classList.contains('btn'),
  );

/**
 * 21st.dev LIVE Component — DNA Helix Cursor (felix-au, ID: 44778)
 * Adapted with strict TypeScript, coarse-pointer guard, and reactive prefers-reduced-motion.
 */
export function DnaCursorSlot({
  containerRef,
  config,
  enabled = true,
}: DnaCursorSlotProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const configRef = useRef<DnaCursorConfig | undefined>(config);

  useEffect(() => {
    configRef.current = config;
  }, [config]);

  useEffect(() => {
    if (!enabled) return;
    if (window.matchMedia('(pointer: coarse)').matches) return;

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = mq.matches;
    const onMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
    };
    mq.addEventListener('change', onMotionChange);

    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) {
      mq.removeEventListener('change', onMotionChange);
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      mq.removeEventListener('change', onMotionChange);
      return;
    }

    const HIST = 72;
    const path: { x: number; y: number }[] = [];
    let mx = -100;
    let my = -100;
    let phase = 0;
    let raf = 0;
    let clickT = -1;
    let circleScale = 1;
    let circleOpacity = 1;
    let showDot = false;
    let active = true;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(container.offsetWidth * dpr));
      canvas.height = Math.max(1, Math.round(container.offsetHeight * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const onMove = (e: MouseEvent) => {
      const r = container.getBoundingClientRect();
      mx = e.clientX - r.left;
      my = e.clientY - r.top;
      showDot = true;
    };
    const onLeave = () => {
      showDot = false;
    };
    const onClick = () => {
      if (configRef.current?.clickAnim !== false && !reducedMotion) {
        clickT = 0;
      }
    };
    const onVisibility = () => {
      active = !document.hidden;
    };

    container.addEventListener('mousemove', onMove, { passive: true });
    container.addEventListener('mouseleave', onLeave);
    container.addEventListener('click', onClick);
    document.addEventListener('visibilitychange', onVisibility);

    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (!active || reducedMotion) {
        ctx.clearRect(0, 0, container.offsetWidth, container.offsetHeight);
        return;
      }

      const {
        color1 = '#8B5CF6',
        color2 = '#22D3EE',
        amplitude = 14,
        speed = 0.085,
        pointerAnim = true,
        pointerScale = 2.8,
        clickAnim = true,
        clickAmpBoost = 38,
      } = configRef.current || {};

      ctx.clearRect(0, 0, container.offsetWidth, container.offsetHeight);
      phase += speed;
      path.push({ x: mx, y: my });
      if (path.length > HIST) path.shift();

      const rect = container.getBoundingClientRect();
      const isPointer =
        showDot && pointerAnim && checkPointer(rect.left + mx, rect.top + my);

      const targetScale = isPointer ? pointerScale : 1.0;
      const targetOpacity = isPointer ? 0.45 : 0.95;
      circleScale += (targetScale - circleScale) * 0.16;
      circleOpacity += (targetOpacity - circleOpacity) * 0.16;

      if (showDot && mx >= 0) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(mx, my, Math.max(1.5, 3.5 * circleScale), 0, Math.PI * 2);
        ctx.fillStyle = '#F0F2FA';
        ctx.globalAlpha = circleOpacity;
        ctx.fill();
        ctx.restore();
      }

      let clickBoost = 0;
      if (clickAnim && clickT >= 0) {
        clickBoost = Math.sin(clickT * Math.PI) * clickAmpBoost;
        clickT += 0.055;
        if (clickT >= 1) clickT = -1;
      }

      if (path.length < 4 || !showDot) return;

      for (let strand = 0; strand < 2; strand++) {
        const phOff = strand * Math.PI;
        ctx.beginPath();
        let started = false;
        path.forEach((p, i) => {
          const t = i / path.length;
          const amp = amplitude * t + clickBoost * t;
          const wp = phase * 0.65 + i * 0.2 + phOff;
          const next = path[Math.min(i + 1, path.length - 1)];
          const prev = path[Math.max(i - 1, 0)];
          const dx = next.x - prev.x;
          const dy = next.y - prev.y;
          const len = Math.sqrt(dx * dx + dy * dy) || 1;
          const nx = -dy / len;
          const ny = dx / len;
          const wx = p.x + nx * Math.sin(wp) * amp;
          const wy = p.y + ny * Math.sin(wp) * amp;
          if (!started) {
            ctx.moveTo(wx, wy);
            started = true;
          } else {
            ctx.lineTo(wx, wy);
          }
        });
        ctx.strokeStyle = strand === 0 ? color1 : color2;
        ctx.lineWidth = 1.75;
        ctx.lineCap = 'round';
        ctx.shadowColor = strand === 0 ? color1 : color2;
        ctx.shadowBlur = clickAnim && clickT >= 0 ? 14 : 6;
        ctx.stroke();
      }

      for (let i = 0; i < path.length; i += 10) {
        const t = i / path.length;
        const amp = amplitude * t + clickBoost * t;
        const wp = phase * 0.65 + i * 0.2;
        const next = path[Math.min(i + 1, path.length - 1)];
        const prev = path[Math.max(i - 1, 0)];
        const dx = next.x - prev.x;
        const dy = next.y - prev.y;
        const len = Math.sqrt(dx * dx + dy * dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;
        const x1 = path[i].x + nx * Math.sin(wp) * amp;
        const y1 = path[i].y + ny * Math.sin(wp) * amp;
        const x2 = path[i].x + nx * Math.sin(wp + Math.PI) * amp;
        const y2 = path[i].y + ny * Math.sin(wp + Math.PI) * amp;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.strokeStyle = 'rgba(200, 210, 255, 0.24)';
        ctx.lineWidth = 1;
        ctx.shadowBlur = 0;
        ctx.stroke();
      }
    };

    raf = requestAnimationFrame(loop);

    return () => {
      container.removeEventListener('mousemove', onMove);
      container.removeEventListener('mouseleave', onLeave);
      container.removeEventListener('click', onClick);
      document.removeEventListener('visibilitychange', onVisibility);
      mq.removeEventListener('change', onMotionChange);
      ro.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [containerRef, enabled]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-30 h-full w-full"
    />
  );
}
