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
  const panX = interpolate(frame, [0, 150], [-5, 5], {
    extrapolateRight: "clamp",
  });
  const panY = interpolate(frame, [0, 150], [-2, 2], {
    extrapolateRight: "clamp",
  });
  const zoom = interpolate(frame, [0, 150], [1.02, 1.05], {
    extrapolateRight: "clamp",
  });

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

      {/* Prismatic highlight ring */}
      <PrismaticHighlight
        x={slide.highlightX}
        y={slide.highlightY}
        w={slide.highlightW}
        h={slide.highlightH}
        delayFrames={25}
        canFill={slide.canFill}
      />

      {/* Companion bubble */}
      <CompanionBubble
        text={slide.bubbleText}
        side={slide.bubbleSide}
        highlightX={slide.highlightX}
        highlightY={slide.highlightY}
        delayFrames={30}
      />

      {/* Step indicator */}
      <StepIndicator step={stepNumber} total={totalSteps} />
    </AbsoluteFill>
  );
};
