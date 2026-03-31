// Glass AI — Desktop Overlay Bridge
// Controls the transparent overlay window that renders on top of other apps
// Only active inside the Tauri desktop app

import { isDesktopApp } from "./desktop-bridge";

export interface OverlayRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface SpotlightElement {
  type: "spotlight";
  rect: OverlayRect;
}

export interface RingElement {
  type: "ring";
  rect: OverlayRect;
}

export interface ArrowElement {
  type: "arrow";
  x: number;
  y: number;
  direction?: "up" | "down" | "left" | "right";
}

export interface DotElement {
  type: "dot";
  x: number;
  y: number;
  number: number;
}

export interface TooltipElement {
  type: "tooltip";
  x: number;
  y: number;
  text: string;
  step?: number;
}

export interface BannerElement {
  type: "banner";
  text: string;
}

export type OverlayElement =
  | SpotlightElement
  | RingElement
  | ArrowElement
  | DotElement
  | TooltipElement
  | BannerElement;

/**
 * Show the overlay window and render the given elements.
 */
export async function showOverlay(elements: OverlayElement[]): Promise<void> {
  if (!isDesktopApp()) return;
  try {
    const tauriCore = (window as any).__TAURI__?.core;
    if (!tauriCore?.invoke) return;

    // Ensure overlay window is visible
    await tauriCore.invoke("show_overlay");

    // Emit overlay-update event to the overlay window
    const tauriEvent = (window as any).__TAURI__?.event;
    if (tauriEvent?.emit) {
      await tauriEvent.emit("overlay-update", {
        action: "render",
        elements,
      });
    }
  } catch (e) {
    console.warn("[Glass AI] Overlay not available:", e);
  }
}

/**
 * Clear all overlay elements and hide the overlay window.
 */
export async function hideOverlay(): Promise<void> {
  if (!isDesktopApp()) return;
  try {
    const tauriCore = (window as any).__TAURI__?.core;
    if (!tauriCore?.invoke) return;

    const tauriEvent = (window as any).__TAURI__?.event;
    if (tauriEvent?.emit) {
      await tauriEvent.emit("overlay-update", { action: "clear" });
    }

    await tauriCore.invoke("hide_overlay");
  } catch (e) {
    console.warn("[Glass AI] Overlay hide failed:", e);
  }
}

/**
 * Update overlay elements without toggling visibility.
 */
export async function updateOverlay(elements: OverlayElement[]): Promise<void> {
  if (!isDesktopApp()) return;
  try {
    const tauriEvent = (window as any).__TAURI__?.event;
    if (tauriEvent?.emit) {
      await tauriEvent.emit("overlay-update", {
        action: "render",
        elements,
      });
    }
  } catch (e) {
    console.warn("[Glass AI] Overlay update failed:", e);
  }
}

/**
 * Show a simple guidance banner at the bottom of the screen.
 */
export async function showGuidanceBanner(text: string): Promise<void> {
  await showOverlay([{ type: "banner", text }]);
}

/**
 * Show a numbered step with arrow pointing at screen coordinates.
 */
export async function showStepOverlay(
  step: number,
  text: string,
  targetX: number,
  targetY: number
): Promise<void> {
  await showOverlay([
    { type: "arrow", x: targetX, y: targetY - 40, direction: "down" },
    { type: "dot", x: targetX, y: targetY - 50, number: step },
    { type: "tooltip", x: targetX + 20, y: targetY + 20, text, step },
  ]);
}
