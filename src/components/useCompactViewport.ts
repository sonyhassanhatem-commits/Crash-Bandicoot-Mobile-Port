import { useEffect, useState } from 'react';

function checkCompactViewport(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window.innerWidth;
  const h = window.innerHeight;
  const coarse = Boolean(window.matchMedia?.('(pointer: coarse)').matches);
  return w < 1024 || h < 620 || (coarse && w <= 1180);
}

export function useCompactViewport(): boolean {
  const [compact, setCompact] = useState<boolean>(() => checkCompactViewport());

  useEffect(() => {
    const update = () => setCompact(checkCompactViewport());
    update();
    window.addEventListener('resize', update);
    const mq = window.matchMedia?.('(pointer: coarse)');
    mq?.addEventListener?.('change', update);
    return () => {
      window.removeEventListener('resize', update);
      mq?.removeEventListener?.('change', update);
    };
  }, []);

  return compact;
}
