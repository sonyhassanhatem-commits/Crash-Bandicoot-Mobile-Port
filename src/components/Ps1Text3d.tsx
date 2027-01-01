import React, { useMemo } from 'react';
import {
  bakeGlyph3d,
  bakeWord3d,
  type Ps1Text3dColor,
} from '../game/ps1Text3dAtlas';

export type Ps1Text3dSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';

const SIZE_HEIGHT_CLASS: Record<Ps1Text3dSize, string> = {
  xs: 'h-[15px] sm:h-[18px]',
  sm: 'h-[19px] sm:h-[22px]',
  md: 'h-[25px] sm:h-[30px]',
  lg: 'h-[35px] sm:h-[43px]',
  xl: 'h-[46px] sm:h-[56px]',
  '2xl': 'h-[56px] sm:h-[70px]',
};

const FALLBACK_COLOR: Record<Ps1Text3dColor, string> = {
  gold: 'ps1-3d-gold',
  orange: 'ps1-3d-orange',
  cream: 'ps1-3d-cream',
  green: 'ps1-3d-green',
  ice: 'ps1-3d-ice',
  red: 'ps1-3d-red',
  purple: 'ps1-3d-purple',
  pink: 'ps1-3d-pink',
  white: 'ps1-3d-cream',
};

interface Ps1Text3dProps {
  text: string;
  color?: Ps1Text3dColor;
  size?: Ps1Text3dSize;
  /** 'word' bakes the whole phrase in a single perspective arch like TitleLogo3d; 'digits' composes cached 3D glyph sprites for 60fps ticking clocks/counters. */
  mode?: 'word' | 'digits';
  arched?: boolean;
  className?: string;
  heightClassName?: string;
  testId?: string;
}

export const Ps1Text3d: React.FC<Ps1Text3dProps> = ({
  text,
  color = 'gold',
  size = 'md',
  mode = 'word',
  arched = true,
  className = '',
  heightClassName,
  testId,
}) => {
  const hClass = heightClassName ?? SIZE_HEIGHT_CLASS[size];

  const bakedWord = useMemo(
    () => (mode === 'word' ? bakeWord3d(text, color, arched) : null),
    [text, color, arched, mode],
  );

  const bakedGlyphs = useMemo(() => {
    if (mode !== 'digits') return null;
    const chars = text.toUpperCase().split('');
    return chars.map((ch, idx) => ({
      ch,
      idx,
      sprite: ch === ' ' ? null : bakeGlyph3d(ch, color),
    }));
  }, [text, color, mode]);

  if (mode === 'digits' && bakedGlyphs) {
    const anyFailed = bakedGlyphs.some((g) => g.ch !== ' ' && !g.sprite);
    if (!anyFailed) {
      return (
        <span
          data-testid={testId}
          className={`inline-flex items-center select-none leading-none align-middle ${className}`}
          style={{
            filter: 'drop-shadow(2px 3px 0 rgba(8, 2, 0, 0.96))',
          }}
        >
          <span className="sr-only">{text}</span>
          {bakedGlyphs.map((g) =>
            g.ch === ' ' || !g.sprite ? (
              <span
                key={g.idx}
                aria-hidden="true"
                className={`inline-block w-[0.38em] shrink-0 ${hClass}`}
              />
            ) : (
              <img
                key={g.idx}
                src={g.sprite.url}
                alt=""
                aria-hidden="true"
                draggable={false}
                className={`inline-block w-auto max-w-none shrink-0 pointer-events-none ${hClass}`}
                style={{
                  imageRendering: 'pixelated',
                  marginRight: '-0.02em',
                  transform: `rotate(${g.idx % 2 === 0 ? -1.6 : 1.6}deg) translateY(${
                    g.idx % 2 === 0 ? -0.3 : 0.5
                  }px)`,
                }}
              />
            ),
          )}
        </span>
      );
    }
  }

  if (bakedWord) {
    return (
      <span
        data-testid={testId}
        className={`inline-flex items-center select-none leading-none align-middle max-w-full ${className}`}
        style={{
          filter:
            size === 'xl' || size === '2xl' || size === 'lg'
              ? 'drop-shadow(2px 4px 0 rgba(8, 2, 0, 0.98))'
              : 'drop-shadow(1px 2px 0 rgba(8, 2, 0, 0.96))',
        }}
      >
        <span className="sr-only">{text}</span>
        <img
          src={bakedWord.url}
          alt=""
          aria-hidden="true"
          draggable={false}
          className={`block w-auto max-w-full object-contain pointer-events-none ${hClass}`}
          style={{ imageRendering: 'pixelated' }}
        />
      </span>
    );
  }

  // Fallback if WebGL unavailable
  return (
    <span
      data-testid={testId}
      className={`ps1-3d-sm ${FALLBACK_COLOR[color]} ${className}`}
    >
      {text}
    </span>
  );
};
