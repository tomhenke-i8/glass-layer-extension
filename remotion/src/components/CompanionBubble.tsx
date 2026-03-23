import React from "react";
import { useCurrentFrame, useVideoConfig, interpolate, spring } from "remotion";

interface Props {
  text: string;
  side: "left" | "right";
  highlightX: number; // percentage
  highlightY: number;
  delayFrames?: number;
}

export const CompanionBubble: React.FC<Props> = ({
  text,
  side,
  highlightX,
  highlightY,
  delayFrames = 25,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const adjustedFrame = frame - delayFrames;
  if (adjustedFrame < 0) return null;

  const fadeIn = interpolate(adjustedFrame, [0, 18], [0, 1], {
    extrapolateRight: "clamp",
  });

  const slideIn = spring({
    frame: adjustedFrame,
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const slideOffset = interpolate(slideIn, [0, 1], [30, 0]);

  // Position bubble near the highlight but on the specified side
  // Keep bubble in safe area
  const bubbleWidth = 340;
  let bubbleLeft: number;
  if (side === "right") {
    bubbleLeft = Math.min(highlightX + 8, 75);
  } else {
    bubbleLeft = Math.max(highlightX - 26, 2);
  }
  
  // Vertically center on highlight, clamped
  const bubbleTop = Math.max(Math.min(highlightY - 5, 75), 5);

  // Subtle float
  const floatY = Math.sin(adjustedFrame * 0.04) * 3;

  return (
    <div
      style={{
        position: "absolute",
        left: `${bubbleLeft}%`,
        top: `${bubbleTop}%`,
        width: bubbleWidth,
        opacity: fadeIn,
        transform: `translateY(${slideOffset + floatY}px)`,
        zIndex: 20,
      }}
    >
      {/* Glass AI companion card */}
      <div
        style={{
          background: "linear-gradient(145deg, #0c4a6e, #164e63)",
          borderRadius: 16,
          padding: "20px 24px",
          boxShadow: "0 8px 32px rgba(0,0,0,0.4), 0 0 0 1px rgba(255,255,255,0.08)",
          position: "relative",
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            marginBottom: 12,
          }}
        >
          <div
            style={{
              width: 28,
              height: 28,
              borderRadius: "50%",
              background: "linear-gradient(135deg, #06b6d4, #0ea5e9)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 14,
            }}
          >
            🔮
          </div>
          <span
            style={{
              color: "#67e8f9",
              fontSize: 14,
              fontWeight: 600,
              letterSpacing: 0.5,
            }}
          >
            Glass AI
          </span>
        </div>
        {/* Text */}
        <p
          style={{
            color: "#e0f2fe",
            fontSize: 17,
            lineHeight: 1.5,
            margin: 0,
            fontWeight: 400,
          }}
        >
          {text}
        </p>
        {/* Chat input bar */}
        <div
          style={{
            marginTop: 14,
            background: "rgba(0,0,0,0.25)",
            borderRadius: 10,
            padding: "8px 14px",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <span style={{ color: "#64748b", fontSize: 13 }}>
            🔍 What do you need help with?
          </span>
        </div>
      </div>
    </div>
  );
};
