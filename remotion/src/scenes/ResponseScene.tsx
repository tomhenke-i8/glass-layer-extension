import React from "react";
import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  spring,
} from "remotion";

/**
 * A scene that shows Glass AI's conversational response after the user's prompt.
 * "Sure, let me take you there!"
 */
export const ResponseScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Background subtle pulse
  const bgPulse = Math.sin(frame * 0.03) * 0.05;

  // Glass AI bubble appears
  const bubbleSpring = spring({
    frame: frame - 5,
    fps,
    config: { damping: 16, stiffness: 140 },
  });
  const bubbleSlide = interpolate(bubbleSpring, [0, 1], [40, 0]);

  // Typing effect for the response text
  const fullText = "Sure! Let me walk you through it. Click here to start...";
  const charsVisible = Math.floor(
    interpolate(frame, [15, 75], [0, fullText.length], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    })
  );
  const displayText = fullText.slice(0, charsVisible);

  // Cursor blink
  const cursorVisible = charsVisible < fullText.length ? Math.sin(frame * 0.3) > 0 : false;

  // Arrow / pointer hint after text finishes
  const arrowFade = interpolate(frame, [80, 95], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const arrowBounce = Math.sin((frame - 80) * 0.12) * 6;

  return (
    <AbsoluteFill
      style={{
        background: "radial-gradient(ellipse at 40% 40%, #0c4a6e, #0a1628)",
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
            background: `radial-gradient(circle, hsla(${190 + i * 30}, 80%, 50%, ${0.06 + bgPulse}) 0%, transparent 70%)`,
            left: `${20 + i * 25}%`,
            top: `${15 + i * 20}%`,
            transform: `translate(${Math.sin(frame * 0.02 + i) * 20}px, ${Math.cos(frame * 0.015 + i) * 15}px)`,
          }}
        />
      ))}

      {/* Glass AI response bubble */}
      <div
        style={{
          opacity: bubbleSpring,
          transform: `translateY(${bubbleSlide}px)`,
          maxWidth: 700,
        }}
      >
        <div
          style={{
            background: "linear-gradient(145deg, #0c4a6e, #164e63)",
            borderRadius: 20,
            padding: "32px 40px",
            boxShadow:
              "0 12px 48px rgba(0,0,0,0.5), 0 0 0 1px rgba(103,232,249,0.15)",
          }}
        >
          {/* Header */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              marginBottom: 20,
            }}
          >
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: "50%",
                background: "linear-gradient(135deg, #06b6d4, #0ea5e9)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 20,
                boxShadow: "0 0 20px rgba(6,182,212,0.3)",
              }}
            >
              🔮
            </div>
            <span
              style={{
                color: "#67e8f9",
                fontSize: 18,
                fontWeight: 600,
                letterSpacing: 0.5,
              }}
            >
              Glass AI
            </span>
          </div>

          {/* Typing response */}
          <p
            style={{
              color: "#e0f2fe",
              fontSize: 30,
              lineHeight: 1.5,
              margin: 0,
              fontWeight: 500,
              minHeight: 90,
            }}
          >
            {displayText}
            {cursorVisible && (
              <span style={{ color: "#67e8f9", fontWeight: 300 }}>|</span>
            )}
          </p>
        </div>

        {/* Arrow hint */}
        <div
          style={{
            opacity: arrowFade,
            display: "flex",
            justifyContent: "center",
            marginTop: 24,
            transform: `translateY(${arrowBounce}px)`,
          }}
        >
          <span style={{ color: "#67e8f9", fontSize: 28 }}>▼</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
