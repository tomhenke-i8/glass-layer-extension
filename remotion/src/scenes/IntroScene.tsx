import React from "react";
import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  spring,
} from "remotion";

export const IntroScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const titleSpring = spring({ frame: frame - 10, fps, config: { damping: 14 } });
  const subtitleFade = interpolate(frame, [30, 50], [0, 1], {
    extrapolateRight: "clamp",
    extrapolateLeft: "clamp",
  });
  const questionFade = interpolate(frame, [55, 75], [0, 1], {
    extrapolateRight: "clamp",
    extrapolateLeft: "clamp",
  });
  const questionSlide = interpolate(frame, [55, 75], [30, 0], {
    extrapolateRight: "clamp",
    extrapolateLeft: "clamp",
  });

  // Background pulse
  const bgPulse = Math.sin(frame * 0.03) * 0.05;

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(ellipse at 40% 40%, #0c4a6e, #0a1628)`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {/* Floating orbs */}
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            width: 200 + i * 100,
            height: 200 + i * 100,
            borderRadius: "50%",
            background: `radial-gradient(circle, hsla(${190 + i * 30}, 80%, 50%, ${0.08 + bgPulse}) 0%, transparent 70%)`,
            left: `${20 + i * 25}%`,
            top: `${15 + i * 20}%`,
            transform: `translate(${Math.sin(frame * 0.02 + i) * 20}px, ${Math.cos(frame * 0.015 + i) * 15}px)`,
          }}
        />
      ))}

      {/* Glass AI logo / title */}
      <div
        style={{
          transform: `scale(${titleSpring}) translateY(${interpolate(titleSpring, [0, 1], [40, 0])}px)`,
          display: "flex",
          alignItems: "center",
          gap: 16,
          marginBottom: 24,
        }}
      >
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: "50%",
            background: "linear-gradient(135deg, #06b6d4, #0ea5e9)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 28,
            boxShadow: "0 0 30px rgba(6,182,212,0.4)",
          }}
        >
          🔮
        </div>
        <span
          style={{
            fontSize: 52,
            fontWeight: 700,
            color: "#e0f2fe",
            letterSpacing: -1,
          }}
        >
          Glass AI
        </span>
      </div>

      {/* Subtitle */}
      <p
        style={{
          opacity: subtitleFade,
          color: "#67e8f9",
          fontSize: 22,
          fontWeight: 500,
          letterSpacing: 2,
          textTransform: "uppercase",
          marginBottom: 50,
        }}
      >
        Interactive Guidance Layer
      </p>

      {/* User question */}
      <div
        style={{
          opacity: questionFade,
          transform: `translateY(${questionSlide}px)`,
          background: "rgba(255,255,255,0.06)",
          border: "1px solid rgba(103,232,249,0.2)",
          borderRadius: 20,
          padding: "28px 48px",
          maxWidth: 700,
          textAlign: "center",
        }}
      >
        <p style={{ color: "#94a3b8", fontSize: 15, margin: "0 0 10px 0" }}>
          You asked:
        </p>
        <p
          style={{
            color: "#f0f9ff",
            fontSize: 28,
            fontWeight: 600,
            lineHeight: 1.4,
            margin: 0,
          }}
        >
          "I want to trademark my business name"
        </p>
      </div>
    </AbsoluteFill>
  );
};
