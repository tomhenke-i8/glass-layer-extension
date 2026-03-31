/**
 * GlassTourEngine — Drives the product tour through FloatingChatPanel's chat interface.
 * Manages tour state, stop progression, pause checkpoints, and extension detection.
 */
import { useState, useCallback, useRef } from "react";
import { GLASS_PRODUCT_TOUR, type TourStop } from "@/lib/tour-definitions";
import { isChromeExtension } from "@/lib/extension-bridge";

export interface TourState {
  isActive: boolean;
  currentStopIndex: number;
  isPaused: boolean;
  hasExtension: boolean;
  styleCaptureUrl: string | null;
  capturedStyles: Array<{ type: string; value: string; label: string }>;
}

const INITIAL_STATE: TourState = {
  isActive: false,
  currentStopIndex: 0,
  isPaused: false,
  hasExtension: false,
  styleCaptureUrl: null,
  capturedStyles: [],
};

export function useTourEngine() {
  const [tourState, setTourState] = useState<TourState>(INITIAL_STATE);
  const stateRef = useRef(tourState);
  stateRef.current = tourState;

  const startTour = useCallback(() => {
    const hasExt = isChromeExtension();
    setTourState({
      ...INITIAL_STATE,
      isActive: true,
      hasExtension: hasExt,
    });
    return GLASS_PRODUCT_TOUR.stops[0];
  }, []);

  const getCurrentStop = useCallback((): TourStop | null => {
    if (!stateRef.current.isActive) return null;
    const stops = GLASS_PRODUCT_TOUR.stops;
    const idx = stateRef.current.currentStopIndex;
    if (idx >= stops.length) return null;
    return stops[idx];
  }, []);

  const advanceTour = useCallback((): TourStop | null => {
    const state = stateRef.current;
    if (!state.isActive) return null;

    const stops = GLASS_PRODUCT_TOUR.stops;
    let nextIdx = state.currentStopIndex + 1;

    // Skip style_capture or style_capture_mock based on extension
    while (nextIdx < stops.length) {
      const stop = stops[nextIdx];
      if (stop.type === "style_capture" && !state.hasExtension) {
        nextIdx++;
        continue;
      }
      if (stop.type === "style_capture_mock" && state.hasExtension) {
        nextIdx++;
        continue;
      }
      break;
    }

    if (nextIdx >= stops.length) {
      setTourState(prev => ({ ...prev, isActive: false }));
      return null;
    }

    const nextStop = stops[nextIdx];
    setTourState(prev => ({
      ...prev,
      currentStopIndex: nextIdx,
      isPaused: !!nextStop.pauseAfter,
    }));
    return nextStop;
  }, []);

  const resumeFromPause = useCallback((): TourStop | null => {
    setTourState(prev => ({ ...prev, isPaused: false }));
    return advanceTour();
  }, [advanceTour]);

  const endTour = useCallback(() => {
    setTourState(INITIAL_STATE);
  }, []);

  const setStyleCaptureUrl = useCallback((url: string) => {
    setTourState(prev => ({ ...prev, styleCaptureUrl: url }));
  }, []);

  const addCapturedStyle = useCallback((style: { type: string; value: string; label: string }) => {
    setTourState(prev => ({
      ...prev,
      capturedStyles: [...prev.capturedStyles, style],
    }));
  }, []);

  return {
    tourState,
    startTour,
    getCurrentStop,
    advanceTour,
    resumeFromPause,
    endTour,
    setStyleCaptureUrl,
    addCapturedStyle,
  };
}
