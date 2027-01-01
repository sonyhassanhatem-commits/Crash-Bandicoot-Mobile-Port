import React from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { registerSW } from 'virtual:pwa-register';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends React.Component<
  {children: React.ReactNode},
  ErrorBoundaryState
> {
  public state: ErrorBoundaryState = {hasError: false, message: ''};

  public static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const message =
      error instanceof Error ? error.message : 'Unable to initialize game renderer.';
    return {hasError: true, message};
  }

  public render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <main className="w-screen h-screen bg-[#0c0704] text-amber-50 flex items-center justify-center p-6">
          <div className="ps1-plank-panel rounded-lg max-w-md w-full p-6 text-center">
            <h1 className="font-display text-2xl sm:text-3xl text-[#ffef00] ps1-outline">
              BANDICOOT ISLAND &apos;96
            </h1>
            <p className="mt-3 font-mono text-xs sm:text-sm text-amber-100">
              Could not start 3D graphics cleanly ({this.state.message}).
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 px-5 py-2.5 bg-[#2c8a31] hover:bg-[#37a83d] border-2 border-[#8df593] font-display text-sm text-white cursor-pointer"
            >
              RETRY LAUNCH
            </button>
          </div>
        </main>
      );
    }
    return this.props.children;
  }
}

if (typeof window !== 'undefined') {
  const w = window as unknown as {
    Capacitor?: { isNativePlatform?: () => boolean };
  };
  const isNative = Boolean(w.Capacitor?.isNativePlatform?.());
  const isHttp = window.location.protocol === 'http:' || window.location.protocol === 'https:';
  if (!isNative && isHttp) {
    registerSW({ immediate: true });
  }
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>,
  );
}
