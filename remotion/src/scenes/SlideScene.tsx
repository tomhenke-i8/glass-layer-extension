import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame, interpolate } from "remotion";
import { PrismaticHighlight } from "../components/PrismaticHighlight";
import { CompanionBubble } from "../components/CompanionBubble";
import { StepIndicator } from "../components/StepIndicator";
import type { SlideData } from "../data/slides";

interface Props {
  slide: SlideData;
  stepNumber: number;
  totalSteps: number;
}

export const SlideScene: React.FC<Props> = ({ slide, stepNumber, totalSteps }) => {
  const frame = useCurrentFrame();

  // Subtle ken-burns style drift
  const panX = interpolate(frame, [0, 200], [-3, 3], {
    extrapolateRight: "clamp",
  });
  const panY = interpolate(frame, [0, 200], [-1, 1], {
    extrapolateRight: "clamp",
  });
  const zoom = interpolate(frame, [0, 200], [1.02, 1.04], {
    extrapolateRight: "clamp",
  });

  // KEY CHANGE: Bubble appears FIRST (frame 12), highlight appears AFTER (frame 50)
  const bubbleDelay = 12;
  const highlightDelay = 50;

  return (
    <AbsoluteFill style={{ background: "#0a1628" }}>
      {/* Screenshot background */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
        }}
      >
        <Img
          src={staticFile(slide.image)}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            transform: `translate(${panX}px, ${panY}px) scale(${zoom})`,
          }}
        />
      </div>

      {/* Subtle dark vignette */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse at center, transparent 50%, rgba(10,22,40,0.4) 100%)",
          pointerEvents: "none",
        }}
      />

      {/* Companion bubble — appears FIRST */}
      <CompanionBubble
        text={slide.bubbleText}
        side={slide.bubbleSide}
        highlightX={slide.highlightX}
        highlightY={slide.highlightY}
        delayFrames={bubbleDelay}
      />

      {/* Prismatic highlight ring — appears AFTER bubble */}
      <PrismaticHighlight
        x={slide.highlightX}
        y={slide.highlightY}
        w={slide.highlightW}
        h={slide.highlightH}
        delayFrames={highlightDelay}
        canFill={slide.canFill}
      />

      {/* Step indicator */}
      <StepIndicator step={stepNumber} total={totalSteps} />
    </AbsoluteFill>
  );
};
