import React from 'react';
import { usePWAInstall } from './usePWAInstall';
import { Ps1Text3d } from './Ps1Text3d';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { canInstall, showIOSPrompt, setShowIOSPrompt, promptInstall } = usePWAInstall();

  if (!canInstall) return null;

  return (
    <>
      <button
        type="button"
        data-testid="pwa-install-btn"
        aria-label="Install offline mobile app"
        onClick={() => void promptInstall()}
        className="pointer-events-auto flex items-center gap-1.5 cursor-pointer transition-transform hover:scale-105 active:translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded px-2 py-1"
      >
        <Ps1Text3d
          text={compact ? 'INSTALL APP' : 'INSTALL MOBILE'}
          color="green"
          size={compact ? 'xs' : 'sm'}
          arched={false}
        />
      </button>

      {showIOSPrompt && (
        <div
          role="dialog"
          aria-label="Install on iPhone or iPad"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 pointer-events-auto"
          onClick={() => setShowIOSPrompt(false)}
        >
          <div
            className="ps1-plank-panel max-w-xs w-full rounded-lg p-5 flex flex-col items-center gap-3 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <Ps1Text3d text="ADD TO HOME" color="gold" size="md" arched={false} />
            <Ps1Text3d text="TAP SHARE THEN ADD" color="cream" size="xs" arched={false} />
            <button
              type="button"
              onClick={() => setShowIOSPrompt(false)}
              className="mt-2 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded px-3 py-1"
            >
              <Ps1Text3d text="OK" color="green" size="sm" arched={false} />
            </button>
          </div>
        </div>
      )}
    </>
  );
};
