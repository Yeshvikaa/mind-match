import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

export type SpatialRailId = 'home' | 'lighting' | 'climate' | 'security' | 'settings';

interface SpatialContextType {
  brightness: number;
  setBrightness: (v: number) => void;
  lightsOn: boolean;
  setLightsOn: (v: boolean) => void;
  activeRail: SpatialRailId;
  setActiveRail: (id: SpatialRailId) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const SpatialContext = createContext<SpatialContextType | undefined>(undefined);

export const SpatialProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [brightness, setBrightnessState] = useState(72);
  const [lightsOn, setLightsOn] = useState(true);
  const [activeRail, setActiveRail] = useState<SpatialRailId>('home');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 2400);
    return () => clearTimeout(t);
  }, [toastMessage]);

  const setBrightness = useCallback((v: number) => {
    setBrightnessState(Math.max(1, Math.min(100, Math.round(v))));
  }, []);

  return (
    <SpatialContext.Provider
      value={{
        brightness,
        setBrightness,
        lightsOn,
        setLightsOn,
        activeRail,
        setActiveRail,
        toastMessage,
        showToast,
      }}>
      {children}
    </SpatialContext.Provider>
  );
};

export const useSpatial = () => {
  const ctx = useContext(SpatialContext);
  if (!ctx) throw new Error('useSpatial must be used inside SpatialProvider');
  return ctx;
};
