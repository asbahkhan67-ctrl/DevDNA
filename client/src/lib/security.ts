import { validateGithubUsername } from '@/services/devdnaClient';

/**
 * Security utilities for DevDNA Phase 6+ (XSS prevention, safe XML escaping,
 * filename sanitization, strict route validation, and safe external URL checks).
 */

const XML_ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/**
 * Strictly escapes untrusted strings for interpolation into standalone SVG/XML documents.
 * Prevents SVG XSS / script tag injection in downloadable GitHub README badges.
 */
export function escapeXml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => XML_ESCAPE_MAP[char] ?? char);
}

/**
 * Strips any character outside [a-zA-Z0-9_-] to ensure downloaded PNG/SVG filenames
 * can never carry path traversal sequences, control characters, or OS-reserved glyphs.
 */
export function sanitizeFilename(raw: string, fallback = 'devdna-export'): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned || fallback;
}

/**
 * Validates that a URL uses an explicit safe http(s) scheme.
 * Blocks `javascript:`, `data:`, `vbscript:`, or malformed protocol-relative URLs.
 */
export function safeHttpUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Validates a hex color string (`#RGB` or `#RRGGBB`) before embedding inside generated SVG markup.
 */
export function safeHexColor(color: string, fallback = '#38BDF8'): string {
  return /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(color) ? color : fallback;
}

/**
 * Validates and cleans a GitHub handle from URL route params.
 */
export function parseRouteHandle(
  raw: string | undefined,
  fallback = 'asbahkhan67-ctrl',
): { handle: string; isValid: boolean; error?: string } {
  if (!raw) {
    return { handle: fallback, isValid: true };
  }
  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    return { handle: fallback, isValid: false, error: 'Malformed username in URL.' };
  }
  const check = validateGithubUsername(decoded);
  if (!check.valid) {
    return {
      handle: fallback,
      isValid: false,
      error: check.error ?? 'Invalid GitHub username.',
    };
  }
  return { handle: check.cleaned, isValid: true };
}

/**
 * Safely copies text to clipboard with fallback returning boolean status.
 */
export async function copyToClipboardSafe(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Triggers a safe Blob download with immediate cleanup (`URL.revokeObjectURL`) to avoid leaks.
 */
export function downloadBlobSafely(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  try {
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  }
}
