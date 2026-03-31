import React from "react";
import { AbsoluteFill } from "remotion";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { IntroScene } from "./scenes/IntroScene";
import { ResponseScene } from "./scenes/ResponseScene";
import { SlideScene } from "./scenes/SlideScene";
import { slides } from "./data/slides";

const SLIDE_DURATION = 180; // ~6 seconds per slide (slowed down)
const INTRO_DURATION = 120; // 4 seconds intro
const RESPONSE_DURATION = 110; // ~3.7s response scene
const TRANSITION_DURATION = 24; // 0.8 second fade

export const MainVideo: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: "#0a1628" }}>
      <TransitionSeries>
        {/* Intro — user asks "I want to trademark my business name" */}
        <TransitionSeries.Sequence durationInFrames={INTRO_DURATION}>
          <IntroScene />
        </TransitionSeries.Sequence>

        {/* Glass AI response — "Sure! Let me walk you through it." */}
        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: TRANSITION_DURATION })}
        />
        <TransitionSeries.Sequence durationInFrames={RESPONSE_DURATION}>
          <ResponseScene />
        </TransitionSeries.Sequence>

        {/* Slides */}
        {slides.map((slide, i) => (
          <React.Fragment key={i}>
            <TransitionSeries.Transition
              presentation={fade()}
              timing={linearTiming({ durationInFrames: TRANSITION_DURATION })}
            />
            <TransitionSeries.Sequence durationInFrames={SLIDE_DURATION}>
              <SlideScene
                slide={slide}
                stepNumber={i + 1}
                totalSteps={slides.length}
              />
            </TransitionSeries.Sequence>
          </React.Fragment>
        ))}
      </TransitionSeries>
    </AbsoluteFill>
  );
};
