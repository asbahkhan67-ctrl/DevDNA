import type { SVGProps } from 'react';
import { getLanguageColor } from '@devdna/shared';
import { cn } from '@/lib/utils';

/**
 * Razor-sharp vector SVG programming language badges & brand marks.
 * Uses exact high-contrast true-hue colors so language badges stay crystal-clear
 * on Obsidian #030712 surfaces and 3D Gene Inspector HUDs.
 */

export interface LanguageVisualSpec {
  color: string;
  bg: string;
  textColor: string;
  shortLabel: string;
}

export const SHARP_LANGUAGE_SPECS: Record<string, LanguageVisualSpec> = {
  TypeScript: { color: '#38BDF8', bg: '#3178C6', textColor: '#FFFFFF', shortLabel: 'TS' },
  JavaScript: { color: '#F7DF1E', bg: '#F7DF1E', textColor: '#0A0E1A', shortLabel: 'JS' },
  Python: { color: '#FFD43B', bg: '#1E3A5F', textColor: '#FFD43B', shortLabel: 'PY' },
  Rust: { color: '#F97316', bg: '#2A1408', textColor: '#FB923C', shortLabel: 'RS' },
  Go: { color: '#00ADD8', bg: '#062633', textColor: '#38BDF8', shortLabel: 'GO' },
  'C++': { color: '#00599C', bg: '#0A2540', textColor: '#60A5FA', shortLabel: 'C++' },
  C: { color: '#64748B', bg: '#162032', textColor: '#CBD5E1', shortLabel: 'C' },
  'C#': { color: '#22C55E', bg: '#0A281A', textColor: '#4ADE80', shortLabel: 'C#' },
  Java: { color: '#ED8B00', bg: '#2B1706', textColor: '#FBBF24', shortLabel: 'JV' },
  Kotlin: { color: '#A855F7', bg: '#23103A', textColor: '#D8B4FE', shortLabel: 'KT' },
  Swift: { color: '#F05138', bg: '#2E110C', textColor: '#FB7185', shortLabel: 'SW' },
  Dart: { color: '#0175C2', bg: '#07223B', textColor: '#38BDF8', shortLabel: 'DT' },
  PHP: { color: '#777BB4', bg: '#1C1E36', textColor: '#A5B4FC', shortLabel: 'PHP' },
  Ruby: { color: '#CC342D', bg: '#2D0D0D', textColor: '#FCA5A5', shortLabel: 'RB' },
  HTML: { color: '#E34F26', bg: '#2E120A', textColor: '#FB923C', shortLabel: '<>' },
  CSS: { color: '#38BDF8', bg: '#0E193E', textColor: '#93C5FD', shortLabel: 'CSS' },
  SCSS: { color: '#CF649A', bg: '#2E1122', textColor: '#F472B6', shortLabel: 'SC' },
  Sass: { color: '#CF649A', bg: '#2E1122', textColor: '#F472B6', shortLabel: 'SA' },
  Less: { color: '#60A5FA', bg: '#0E1F3E', textColor: '#93C5FD', shortLabel: 'LS' },
  Assembly: { color: '#CBD5E1', bg: '#1E293B', textColor: '#F1F5F9', shortLabel: 'ASM' },
  Lean: { color: '#A78BFA', bg: '#1F1338', textColor: '#DDD6FE', shortLabel: 'LN' },
  Makefile: { color: '#94A3B8', bg: '#182130', textColor: '#CBD5E1', shortLabel: 'MK' },
  CMake: { color: '#60A5FA', bg: '#0D213D', textColor: '#93C5FD', shortLabel: 'CM' },
  SQL: { color: '#E11D48', bg: '#2C0A17', textColor: '#FDA4AF', shortLabel: 'SQL' },
  Shell: { color: '#22C55E', bg: '#082615', textColor: '#4ADE80', shortLabel: '>_' },
  PowerShell: { color: '#3B82F6', bg: '#0B1D3D', textColor: '#60A5FA', shortLabel: 'PS' },
  Vue: { color: '#42B883', bg: '#0A261B', textColor: '#34D399', shortLabel: 'V' },
  Svelte: { color: '#FF3E00', bg: '#2E0F06', textColor: '#FB923C', shortLabel: 'SV' },
  Astro: { color: '#FF5D01', bg: '#2D1206', textColor: '#FDBA74', shortLabel: 'AS' },
  Dockerfile: { color: '#2496ED', bg: '#08233C', textColor: '#38BDF8', shortLabel: 'DK' },
  CUDA: { color: '#76B900', bg: '#1A2906', textColor: '#A3E635', shortLabel: 'CU' },
  GLSL: { color: '#C084FC', bg: '#220F38', textColor: '#E9D5FF', shortLabel: 'GL' },
  Zig: { color: '#F7A41D', bg: '#2B1B05', textColor: '#FCD34D', shortLabel: 'ZIG' },
  Solidity: { color: '#94A3B8', bg: '#151E30', textColor: '#E2E8F0', shortLabel: 'SOL' },
  'Jupyter Notebook': { color: '#F37626', bg: '#2C1406', textColor: '#FDBA74', shortLabel: 'NB' },
};

export function getSharpLanguageSpec(language: string): LanguageVisualSpec {
  const exact = SHARP_LANGUAGE_SPECS[language];
  if (exact) return exact;
  const fallbackColor = getLanguageColor(language);
  const shortLabel = language
    .replace(/[^a-zA-Z0-9+#]/g, '')
    .slice(0, 2)
    .toUpperCase() || '??';
  return {
    color: fallbackColor,
    bg: '#0E172A',
    textColor: fallbackColor,
    shortLabel,
  };
}

export interface LanguageIconProps extends Omit<SVGProps<SVGSVGElement>, 'children'> {
  language: string;
  size?: number;
}

/**
 * Crisp geometric vector brand mark per programming language (viewBox 24×24, pixel-sharp).
 */
export function LanguageIcon({
  language,
  size = 20,
  className,
  ...props
}: LanguageIconProps) {
  const spec = getSharpLanguageSpec(language);

  switch (language) {
    case 'TypeScript':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={cn('shrink-0', className)}
          {...props}
        >
          <rect x="1.5" y="1.5" width="21" height="21" rx="4.5" fill="#3178C6" />
          <path
            d="M6.2 11.4H12.2V13.1H10.1V18.8H8.3V13.1H6.2V11.4Z"
            fill="#FFFFFF"
          />
          <path
            d="M17.8 13.4C17.2 13 16.5 12.8 15.8 12.8C15 12.8 14.5 13.1 14.5 13.6C14.5 14.2 15.1 14.4 16.1 14.7C17.6 15.2 18.6 15.8 18.6 17.2C18.6 18.7 17.4 19.6 15.5 19.6C14.3 19.6 13.2 19.3 12.4 18.7L13.1 17.2C13.8 17.7 14.6 18 15.4 18C16.3 18 16.8 17.7 16.8 17.2C16.8 16.6 16.2 16.4 15.1 16C13.7 15.6 12.7 15 12.7 13.6C12.7 12.2 13.9 11.2 15.7 11.2C16.8 11.2 17.7 11.5 18.4 11.9L17.8 13.4Z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case 'JavaScript':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={cn('shrink-0', className)}
          {...props}
        >
          <rect x="1.5" y="1.5" width="21" height="21" rx="4.5" fill="#F7DF1E" />
          <path
            d="M11.6 11.2V16.8C11.6 18.6 10.6 19.6 8.8 19.6C7.7 19.6 6.8 19.2 6.2 18.6L7.3 17.2C7.7 17.6 8.1 17.9 8.7 17.9C9.4 17.9 9.8 17.5 9.8 16.6V11.2H11.6Z"
            fill="#0A0E1A"
          />
          <path
            d="M18 13.3C17.4 12.9 16.8 12.7 16.1 12.7C15.3 12.7 14.9 13 14.9 13.5C14.9 14.1 15.4 14.3 16.4 14.6C17.9 15.1 18.8 15.7 18.8 17.1C18.8 18.6 17.6 19.6 15.7 19.6C14.5 19.6 13.4 19.2 12.6 18.5L13.5 17.1C14.1 17.6 14.9 17.9 15.7 17.9C16.5 17.9 17 17.6 17 17.1C17 16.5 16.4 16.3 15.4 15.9C13.9 15.4 13.1 14.8 13.1 13.5C13.1 12.1 14.2 11.1 16 11.1C17 11.1 17.9 11.4 18.6 11.9L18 13.3Z"
            fill="#0A0E1A"
          />
        </svg>
      );

    case 'Python':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={cn('shrink-0', className)}
          {...props}
        >
          <rect x="1.5" y="1.5" width="21" height="21" rx="4.5" fill="#0B192C" stroke="#38BDF8" strokeOpacity="0.4" />
          <path
            d="M11.8 5.2C8.6 5.2 8.8 6.6 8.8 6.6V8.6H12V9.3H7.5C7.5 9.3 5.2 9 5.2 12.1C5.2 15.2 7.2 15.1 7.2 15.1H8.4V13.4C8.4 13.4 8.3 11.4 10.4 11.4H13.6C13.6 11.4 15.3 11.4 15.3 9.7V6.9C15.3 6.9 15.6 5.2 11.8 5.2ZM10.1 6.4C10.5 6.4 10.8 6.7 10.8 7.1C10.8 7.5 10.5 7.8 10.1 7.8C9.7 7.8 9.4 7.5 9.4 7.1C9.4 6.7 9.7 6.4 10.1 6.4Z"
            fill="#38BDF8"
          />
          <path
            d="M12.2 18.8C15.4 18.8 15.2 17.4 15.2 17.4V15.4H12V14.7H16.5C16.5 14.7 18.8 15 18.8 11.9C18.8 8.8 16.8 8.9 16.8 8.9H15.6V10.6C15.6 10.6 15.7 12.6 13.6 12.6H10.4C10.4 12.6 8.7 12.6 8.7 14.3V17.1C8.7 17.1 8.4 18.8 12.2 18.8ZM13.9 17.6C13.5 17.6 13.2 17.3 13.2 16.9C13.2 16.5 13.5 16.2 13.9 16.2C14.3 16.2 14.6 16.5 14.6 16.9C14.6 17.3 14.3 17.6 13.9 17.6Z"
            fill="#FFD43B"
          />
        </svg>
      );

    case 'Rust':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={cn('shrink-0', className)}
          {...props}
        >
          <rect x="1.5" y="1.5" width="21" height="21" rx="4.5" fill="#1F1008" stroke="#F97316" strokeOpacity="0.55" />
          <circle cx="12" cy="12" r="6.4" stroke="#FB923C" strokeWidth="1.7" strokeDasharray="2.3 1.4" />
          <path
            d="M9.4 15.2V8.8H12.7C14 8.8 14.8 9.5 14.8 10.6C14.8 11.5 14.3 12.1 13.4 12.3L15.1 15.2H13.4L11.9 12.6H10.9V15.2H9.4ZM10.9 11.4H12.5C13 11.4 13.3 11.1 13.3 10.6C13.3 10.2 13 9.9 12.5 9.9H10.9V11.4Z"
            fill="#FDBA74"
          />
        </svg>
      );

    case 'Go':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={cn('shrink-0', className)}
          {...props}
        >
          <rect x="1.5" y="1.5" width="21" height="21" rx="4.5" fill="#062433" stroke="#00ADD8" strokeOpacity="0.6" />
          <path d="M4.5 9.5H7.2M3.8 12H6.5M4.8 14.5H7" stroke="#38BDF8" strokeWidth="1.4" strokeLinecap="round" />
          <path
            d="M11.6 15.4C9.7 15.4 8.4 14 8.4 12C8.4 10 9.7 8.6 11.7 8.6C12.8 8.6 13.6 9 14.1 9.6L13 10.7C12.6 10.3 12.2 10.1 11.7 10.1C10.6 10.1 10 10.9 10 12C10 13.1 10.6 13.9 11.6 13.9C12.3 13.9 12.8 13.6 12.9 13H11.5V11.7H14.5V12.5C14.5 14.3 13.3 15.4 11.6 15.4Z"
            fill="#7DD3FC"
          />
          <circle cx="17.4" cy="12" r="2.6" stroke="#38BDF8" strokeWidth="1.6" />
        </svg>
      );

    case 'C++':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={cn('shrink-0', className)}
          {...props}
        >
          <path
            d="M12 2L20.5 6.9V17.1L12 22L3.5 17.1V6.9L12 2Z"
            fill="#0A274A"
            stroke="#3B82F6"
            strokeWidth="1.4"
          />
          <path
            d="M11.2 15.5C9.1 15.5 7.5 14 7.5 12C7.5 10 9.1 8.5 11.2 8.5C12.4 8.5 13.4 9 14 9.9L12.6 10.8C12.2 10.3 11.8 10 11.2 10C10 10 9.2 10.8 9.2 12C9.2 13.2 10 14 11.2 14C11.8 14 12.3 13.7 12.6 13.2L14 14.1C13.4 15 12.4 15.5 11.2 15.5Z"
            fill="#FFFFFF"
          />
          <path
            d="M15.3 10.6V13.4M13.9 12H16.7M18.3 10.6V13.4M16.9 12H19.7"
            stroke="#60A5FA"
            strokeWidth="1.35"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'Vue':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={cn('shrink-0', className)}
          {...props}
        >
          <rect x="1.5" y="1.5" width="21" height="21" rx="4.5" fill="#0A2118" stroke="#42B883" strokeOpacity="0.5" />
          <path d="M5 6.8H8.2L12 13.4L15.8 6.8H19L12 18.8L5 6.8Z" fill="#42B883" />
          <path d="M8.2 6.8H10.5L12 9.4L13.5 6.8H15.8L12 13.4L8.2 6.8Z" fill="#35495E" />
        </svg>
      );

    case 'Shell':
    case 'PowerShell':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={cn('shrink-0', className)}
          {...props}
        >
          <rect x="1.5" y="1.5" width="21" height="21" rx="4.5" fill={spec.bg} stroke={spec.color} strokeOpacity="0.6" />
          <path d="M6.5 9L10.5 12L6.5 15" stroke={spec.textColor} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M12.5 15H17.2" stroke={spec.textColor} strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    case 'Dockerfile':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={cn('shrink-0', className)}
          {...props}
        >
          <rect x="1.5" y="1.5" width="21" height="21" rx="4.5" fill="#082036" stroke="#2496ED" strokeOpacity="0.6" />
          <rect x="6" y="10.2" width="2.4" height="2.2" rx="0.4" fill="#38BDF8" />
          <rect x="9.1" y="10.2" width="2.4" height="2.2" rx="0.4" fill="#38BDF8" />
          <rect x="12.2" y="10.2" width="2.4" height="2.2" rx="0.4" fill="#38BDF8" />
          <rect x="9.1" y="7.3" width="2.4" height="2.2" rx="0.4" fill="#7DD3FC" />
          <rect x="12.2" y="7.3" width="2.4" height="2.2" rx="0.4" fill="#7DD3FC" />
          <path d="M5 13.4H17.2C18.2 13.4 19 12.8 19.3 12C19.8 12.6 19.8 13.6 19.2 14.3C18.3 15.8 16.4 17 13.2 17H9.2C6.8 17 5 15.5 5 13.4Z" fill="#2496ED" />
        </svg>
      );

    default:
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={cn('shrink-0', className)}
          {...props}
        >
          <rect
            x="1.5"
            y="1.5"
            width="21"
            height="21"
            rx="4.5"
            fill={spec.bg}
            stroke={spec.color}
            strokeWidth="1.25"
            strokeOpacity="0.8"
          />
          <text
            x="12"
            y="15.3"
            textAnchor="middle"
            fill={spec.textColor}
            fontSize={spec.shortLabel.length > 2 ? '7.2' : '8.8'}
            fontWeight="700"
            fontFamily="JetBrains Mono, ui-monospace, monospace"
          >
            {spec.shortLabel}
          </text>
        </svg>
      );
  }
}

export interface LanguagePillProps {
  language: string;
  percent?: number;
  active?: boolean;
  onClick?: () => void;
  className?: string;
}

/** Sharp language pill combining crisp SVG LanguageIcon + true-hue indicator + percentage. */
export function LanguagePill({
  language,
  percent,
  active = false,
  onClick,
  className,
}: LanguagePillProps) {
  const spec = getSharpLanguageSpec(language);
  const Component = onClick ? 'button' : 'span';

  return (
    <Component
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition-all',
        onClick && 'cursor-pointer',
        active
          ? 'border-sky-400/70 bg-sky-500/15 text-white shadow-[0_0_18px_-6px_rgba(56,189,248,0.65)]'
          : 'border-white/10 bg-[#080F1F]/85 text-slate-200 hover:border-sky-400/35 hover:text-white',
        className,
      )}
    >
      <LanguageIcon language={language} size={17} />
      <span>{language}</span>
      {percent !== undefined && (
        <span
          className="font-mono-tabular text-[11px] font-semibold"
          style={{ color: spec.color }}
        >
          {Math.round(percent)}%
        </span>
      )}
    </Component>
  );
}
