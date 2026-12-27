import React from 'react';

export const SpinWhirlSvg: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
    <path
      d="M5 10 C8 5.5, 20 5.5, 23 10"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.8"
      strokeLinecap="round"
    />
    <path
      d="M20.5 6.8 L23.8 10.4 L19.2 11.4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M23 18 C20 22.5, 8 22.5, 5 18"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.8"
      strokeLinecap="round"
    />
    <path
      d="M7.5 21.2 L4.2 17.6 L8.8 16.6"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="14" cy="14" r="2.6" fill="currentColor" />
  </svg>
);

export const JumpChevronSvg: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
    <path
      d="M6.5 14.5 L14 6.5 L21.5 14.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M9 21 L14 15.8 L19 21"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity="0.88"
    />
  </svg>
);

export const PlayTriangleSvg: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <polygon
      points="6,4 20,12 6,20"
      fill="currentColor"
      stroke="#140802"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
  </svg>
);

export const IslandCompassSvg: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2.3" />
    <polygon points="12,5.5 14.5,12 12,18.5 9.5,12" fill="currentColor" />
  </svg>
);

export const TimberGearSvg: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M12 8.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 0 0 0-7Zm0-5.5l1.6 2.1l2.6-.3l.5 2.5l2.3 1.2l-.9 2.4l1.3 2.2l-1.9 1.7l.1 2.6l-2.5.6l-1.2 2.3l-2.4-.8L9.8 21l-1.6-2.1l-2.6.3l-.5-2.5l-2.3-1.2l.9-2.4L2.4 11l1.9-1.7l-.1-2.6l2.5-.6L7.9 3.8l2.4.8L12 3Z"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
  </svg>
);

export const FilmClapperSvg: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="3.5" y="6" width="17" height="13" rx="2" fill="none" stroke="currentColor" strokeWidth="2.2" />
    <polygon points="10,9.5 16,12.5 10,15.5" fill="currentColor" />
  </svg>
);

export const BackArrowSvg: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M15 5 L7 12 L15 19"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M8 12 H20" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
  </svg>
);

export const RestartLoopSvg: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M4.5 12a7.5 7.5 0 1 1 2.2 5.3"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
    />
    <polygon points="4.5,14 2.2,9.5 7.4,10.2" fill="currentColor" />
  </svg>
);

export type Ps1ButtonTone = 'emerald' | 'crate' | 'wood' | 'danger';

interface Ps1TactileButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: Ps1ButtonTone;
  icon?: React.ReactNode;
  subtitle?: string;
}

const TONE_CLASS: Record<Ps1ButtonTone, string> = {
  emerald: 'ps1-btn ps1-btn-emerald text-white',
  crate: 'ps1-btn ps1-btn-crate text-[#fff8e1]',
  wood: 'ps1-btn ps1-btn-wood text-amber-100',
  danger: 'ps1-btn ps1-btn-danger text-[#ffe8e3]',
};

export const Ps1TactileButton: React.FC<Ps1TactileButtonProps> = ({
  tone = 'wood',
  icon,
  subtitle,
  children,
  className = '',
  ...rest
}) => {
  return (
    <button
      type="button"
      className={`group rounded-lg cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe36e] flex items-center justify-center gap-2.5 min-h-[46px] px-4 py-2.5 ${TONE_CLASS[tone]} ${className}`}
      {...rest}
    >
      {/* Decorative carved brass corner rivets */}
      <span
        aria-hidden="true"
        className="absolute top-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-[#ffd666]/65 border border-[#1c0b02]/75 pointer-events-none"
      />
      <span
        aria-hidden="true"
        className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#ffd666]/65 border border-[#1c0b02]/75 pointer-events-none"
      />
      {icon && <span className="shrink-0 drop-shadow-[0_2px_0_#140802]">{icon}</span>}
      <span className="flex flex-col items-center leading-tight min-w-0">
        <span className="font-display tracking-wide ps1-outline-sm whitespace-nowrap truncate max-w-full">
          {children}
        </span>
        {subtitle && (
          <span className="font-mono text-[10px] font-bold tracking-wider text-[#fff2c2]/90 ps1-outline-sm whitespace-nowrap truncate max-w-full">
            {subtitle}
          </span>
        )}
      </span>
    </button>
  );
};
