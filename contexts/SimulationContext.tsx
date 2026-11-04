import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';

interface Toast {
  id: number;
  message: string;
  type: 'info' | 'simulation';
}

interface SimulationContextType {
  guidedMode: boolean;
  setGuidedMode: (enabled: boolean) => void;
  showToast: (message: string, type?: 'info' | 'simulation') => void;
  toasts: Toast[];
}

const SimulationContext = createContext<SimulationContextType | undefined>(undefined);

export const SimulationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [guidedMode, setGuidedMode] = useState(true);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback((message: string, type: 'info' | 'simulation' = 'info') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  }, []);

  return (
    <SimulationContext.Provider value={{ guidedMode, setGuidedMode, showToast, toasts }}>
      {children}
    </SimulationContext.Provider>
  );
};

export const useSimulation = () => {
  const context = useContext(SimulationContext);
  if (!context) {
    throw new Error('useSimulation must be used within a SimulationProvider');
  }
  return context;
};

/**
 * Analytics hook for the sim funnel. GTM is loaded in index.html, so
 * dataLayer pushes are cheap and let us measure sim_start →
 * bios_complete → desktop_reached → sim_cta_click. Guarded: no-op
 * when dataLayer is unavailable (ad blockers, preview builds).
 */
export const trackEvent = (event: string, params?: Record<string, unknown>) => {
  try {
    const w = window as unknown as { dataLayer?: unknown[] };
    if (Array.isArray(w.dataLayer)) {
      w.dataLayer.push({ event, ...(params || {}) });
    }
  } catch {
    // Analytics must never break the simulation.
  }
};

/** Open a real (non-simulated) page: exit fullscreen first so the new tab is visible. */
export const openExternal = (url: string) => {
  try {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => undefined);
    }
  } catch {
    // ignore
  }
  window.open(url, '_blank', 'noopener');
};