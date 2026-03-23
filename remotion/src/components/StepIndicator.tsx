import React from "react";
import { useCurrentFrame, interpolate } from "remotion";

interface Props {
  step: number;
  total: number;
}

export const StepIndicator: React.FC<Props> = ({ step, total }) => {
  const frame = useCurrentFrame();

  const fadeIn = interpolate(frame, [10, 25], [0, 1], {
    extrapolateRight: "clamp",
    extrapolateLeft: "clamp",
  });

  return (
    <div
      style={{
        position: "absolute",
        top: 24,
        left: 24,
        opacity: fadeIn,
        zIndex: 30,
        display: "flex",
        alignItems: "center",
        gap: 8,
      }}
    >
      <div
        style={{
          background: "linear-gradient(135deg, #0c4a6e, #164e63)",
          borderRadius: 12,
          padding: "8px 16px",
          display: "flex",
          alignItems: "center",
          gap: 10,
          boxShadow: "0 4px 16px rgba(0,0,0,0.3)",
          border: "1px solid rgba(103,232,249,0.2)",
        }}
      >
        <span style={{ color: "#67e8f9", fontSize: 13, fontWeight: 600 }}>
          Step {step} of {total}
        </span>
        {/* Progress dots */}
        <div style={{ display: "flex", gap: 4 }}>
          {Array.from({ length: total }).map((_, i) => (
            <div
              key={i}
              style={{
                width: 6,
                height: 6,
                borderRadius: "50%",
                background:
                  i < step
                    ? "linear-gradient(135deg, #06b6d4, #0ea5e9)"
                    : "rgba(255,255,255,0.15)",
                transition: "none",
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
