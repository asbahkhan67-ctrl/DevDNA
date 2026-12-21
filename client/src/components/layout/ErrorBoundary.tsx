import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, Home, RotateCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * Global React Error Boundary ensuring unexpected UI or WebGL errors render a
 * crisp Obsidian Lab recovery screen rather than a blank white page.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    if (import.meta.env.DEV) {
      console.error('[DevDNA ErrorBoundary]', error, info.componentStack);
    }
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <main className="flex min-h-screen items-center justify-center bg-[#030712] px-4 text-[#F3F6FC]">
        <div className="w-full max-w-md rounded-3xl border border-rose-400/25 bg-[#060D1E] p-7 text-center shadow-[0_24px_80px_rgba(0,0,0,0.75)]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-400/35 bg-rose-500/15 text-rose-300">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-display text-xl font-bold text-white">
            Something went wrong in this view
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            DevDNA caught an unexpected rendering error so the rest of your session stays safe.
            Reload this screen or jump back to the home page.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-sky-400 px-4 py-2 text-xs font-bold text-[#030712] transition-colors hover:bg-sky-300"
            >
              <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
              Reload View
            </button>
            <a
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-sky-400/40 hover:text-white"
            >
              <Home className="h-3.5 w-3.5" aria-hidden="true" />
              Return Home
            </a>
          </div>
        </div>
      </main>
    );
  }
}

export default ErrorBoundary;
