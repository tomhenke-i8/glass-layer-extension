import React from "react";
import { useCurrentFrame, useVideoConfig, interpolate, spring } from "remotion";

interface Props {
  x: number; // percentage
  y: number;
  w: number;
  h: number;
  delayFrames?: number;
  canFill?: boolean;
}

export const PrismaticHighlight: React.FC<Props> = ({
  x,
  y,
  w,
  h,
  delayFrames = 20,
  canFill,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const adjustedFrame = frame - delayFrames;
  if (adjustedFrame < 0) return null;

  const fadeIn = interpolate(adjustedFrame, [0, 20], [0, 1], {
    extrapolateRight: "clamp",
  });

  const scaleSpring = spring({
    frame: adjustedFrame,
    fps,
    config: { damping: 15, stiffness: 120 },
  });

  const pulse = Math.sin(adjustedFrame * 0.08) * 0.15 + 1;
  const glowPulse = Math.sin(adjustedFrame * 0.06) * 8 + 20;

  // Prismatic hue rotation
  const hue = (adjustedFrame * 2) % 360;

  const left = `${x - w / 2}%`;
  const top = `${y - h / 2}%`;
  const width = `${w}%`;
  const height = `${h}%`;

  return (
    <div
      style={{
        position: "absolute",
        left,
        top,
        width,
        height,
        opacity: fadeIn,
        transform: `scale(${scaleSpring * pulse})`,
        pointerEvents: "none",
        zIndex: 10,
      }}
    >
      {/* Outer glow */}
      <div
        style={{
          position: "absolute",
          inset: -12,
          borderRadius: 16,
          border: `3px solid hsla(${hue}, 80%, 60%, 0.6)`,
          boxShadow: `
            0 0 ${glowPulse}px hsla(${hue}, 80%, 60%, 0.4),
            0 0 ${glowPulse * 2}px hsla(${(hue + 60) % 360}, 80%, 60%, 0.2),
            inset 0 0 ${glowPulse}px hsla(${hue}, 80%, 60%, 0.1)
          `,
        }}
      />
      {/* Inner ring */}
      <div
        style={{
          position: "absolute",
          inset: -4,
          borderRadius: 12,
          border: `2px solid hsla(${(hue + 120) % 360}, 90%, 70%, 0.8)`,
          boxShadow: `0 0 12px hsla(${(hue + 120) % 360}, 90%, 70%, 0.3)`,
        }}
      />
      {/* Fill badge */}
      {canFill && adjustedFrame > 30 && (
        <div
          style={{
            position: "absolute",
            bottom: -36,
            left: "50%",
            transform: `translateX(-50%) scale(${interpolate(
              adjustedFrame - 30,
              [0, 15],
              [0, 1],
              { extrapolateRight: "clamp" }
            )})`,
            background: "linear-gradient(135deg, #0ea5e9, #06b6d4)",
            color: "white",
            padding: "6px 16px",
            borderRadius: 20,
            fontSize: 16,
            fontWeight: 600,
            whiteSpace: "nowrap",
            boxShadow: "0 4px 12px rgba(6,182,212,0.4)",
          }}
        >
          ✨ I can fill this for you
        </div>
      )}
    </div>
  );
};
