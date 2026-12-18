import React, { useEffect, useRef, useState } from 'react';

interface ProximityBlackoutOverlayProps {
  active: boolean;
  onWake: () => void;
}

export const ProximityBlackoutOverlay: React.FC<ProximityBlackoutOverlayProps> = ({
  active,
  onWake,
}) => {
  const [showHint, setShowHint] = useState(false);
  const lastTapRef = useRef<number>(0);
  const hintTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!active) {
      setShowHint(false);
    }
    return () => {
      if (hintTimerRef.current) {
        window.clearTimeout(hintTimerRef.current);
      }
    };
  }, [active]);

  if (!active) return null;

  const handleInteraction = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const now = Date.now();
    if (now - lastTapRef.current < 340) {
      lastTapRef.current = 0;
      onWake();
      return;
    }
    lastTapRef.current = now;
    setShowHint(true);
    if (hintTimerRef.current) {
      window.clearTimeout(hintTimerRef.current);
    }
    hintTimerRef.current = window.setTimeout(() => {
      setShowHint(false);
    }, 1800);
  };

  return (
    <div
      role="dialog"
      aria-label="Screen darkened while held near ear"
      onClick={handleInteraction}
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black select-none touch-none"
    >
      <p
        className={`text-xs tracking-wide text-neutral-500 transition-opacity duration-200 ${
          showHint ? 'opacity-100' : 'opacity-0'
        }`}
      >
        Ear blackout active · Double-tap to wake
      </p>
    </div>
  );
};
