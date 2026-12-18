import { useCallback, useEffect, useRef, useState } from 'react';

interface ProximitySensorLike {
  near?: boolean;
  addEventListener: (type: string, listener: () => void) => void;
  removeEventListener: (type: string, listener: () => void) => void;
  start: () => void;
  stop: () => void;
}

interface WakeLockSentinelLike {
  release: () => Promise<void>;
}

export function useProximityBlackout(opts: {
  enabled: boolean;
  isInCall: boolean;
  isPlaying: boolean;
}) {
  const { enabled, isInCall, isPlaying } = opts;
  const [sensorSupported, setSensorSupported] = useState(false);
  const [isNear, setIsNear] = useState(false);
  const [manualBlackout, setManualBlackout] = useState(false);
  const wakeLockRef = useRef<WakeLockSentinelLike | null>(null);

  const releaseWakeLock = useCallback(async () => {
    if (wakeLockRef.current) {
      try {
        await wakeLockRef.current.release();
      } catch {
        // ignore
      }
      wakeLockRef.current = null;
    }
  }, []);

  const requestWakeLock = useCallback(async () => {
    const nav = navigator as Navigator & {
      wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
    };
    if (!nav.wakeLock || wakeLockRef.current) return;
    try {
      wakeLockRef.current = await nav.wakeLock.request('screen');
    } catch {
      // ignore permission or browser restrictions
    }
  }, []);

  // Acquire/release screen wake lock based on active playback
  useEffect(() => {
    if (isInCall && isPlaying) {
      void requestWakeLock();
    } else {
      void releaseWakeLock();
      setManualBlackout(false);
      setIsNear(false);
    }
    return () => {
      void releaseWakeLock();
    };
  }, [isInCall, isPlaying, requestWakeLock, releaseWakeLock]);

  // Re-acquire wake lock when returning to foreground
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && isInCall && isPlaying) {
        void requestWakeLock();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [isInCall, isPlaying, requestWakeLock]);

  // Listen to hardware proximity sensor when available
  useEffect(() => {
    if (!enabled || !isInCall || !isPlaying) {
      setIsNear(false);
      return;
    }

    let sensor: ProximitySensorLike | null = null;
    const win = window as unknown as {
      ProximitySensor?: new (opts?: { frequency?: number }) => ProximitySensorLike;
    };

    const handleReading = () => {
      if (sensor && typeof sensor.near === 'boolean') {
        setIsNear(sensor.near);
      }
    };

    if (typeof win.ProximitySensor === 'function') {
      try {
        sensor = new win.ProximitySensor({ frequency: 5 });
        setSensorSupported(true);
        sensor.addEventListener('reading', handleReading);
        sensor.start();
      } catch {
        setSensorSupported(false);
      }
    }

    const handleLegacyProximity = (event: Event) => {
      const e = event as Event & { value?: number; max?: number; near?: boolean };
      setSensorSupported(true);
      if (typeof e.near === 'boolean') {
        setIsNear(e.near);
      } else if (typeof e.value === 'number') {
        setIsNear(e.value < 3);
      }
    };

    window.addEventListener('deviceproximity', handleLegacyProximity);
    window.addEventListener('userproximity', handleLegacyProximity);

    return () => {
      if (sensor) {
        try {
          sensor.removeEventListener('reading', handleReading);
          sensor.stop();
        } catch {
          // ignore
        }
      }
      window.removeEventListener('deviceproximity', handleLegacyProximity);
      window.removeEventListener('userproximity', handleLegacyProximity);
    };
  }, [enabled, isInCall, isPlaying]);

  const isBlackoutActive = enabled && isInCall && isPlaying && (isNear || manualBlackout);

  return {
    sensorSupported,
    isNear,
    manualBlackout,
    isBlackoutActive,
    triggerBlackout: () => setManualBlackout(true),
    clearBlackout: () => {
      setManualBlackout(false);
      setIsNear(false);
    },
  };
}
