export interface SlideData {
  image: string;
  // Highlight center as percentage of image
  highlightX: number;
  highlightY: number;
  highlightW: number;
  highlightH: number;
  // Bubble
  bubbleText: string;
  bubbleSide: "left" | "right";
  // Optional: offer to fill
  canFill?: boolean;
}

export const slides: SlideData[] = [
  {
    image: "images/slide-01.png",
    highlightX: 74,
    highlightY: 12,
    highlightW: 11,
    highlightH: 6,
    bubbleText: "Click 'MyUSPTO / Sign in' to access the trademark portal.",
    bubbleSide: "left",
  },
  {
    image: "images/slide-02.png",
    highlightX: 38,
    highlightY: 60,
    highlightW: 36,
    highlightH: 12,
    bubbleText: "Choose your account type — create a new one if this is your first time.",
    bubbleSide: "right",
  },
  {
    image: "images/slide-03.png",
    highlightX: 28,
    highlightY: 48,
    highlightW: 26,
    highlightH: 32,
    bubbleText: "Fill out the registration form. I can fill this for you if you'd like.",
    bubbleSide: "right",
    canFill: true,
  },
  {
    image: "images/slide-04.png",
    highlightX: 58,
    highlightY: 82,
    highlightW: 10,
    highlightH: 7,
    bubbleText: "Click 'Next' to proceed to identity verification.",
    bubbleSide: "left",
  },
  {
    image: "images/slide-05.png",
    highlightX: 58,
    highlightY: 80,
    highlightW: 10,
    highlightH: 7,
    bubbleText: "Confirm your identity method and click 'Next' again.",
    bubbleSide: "left",
  },
  {
    image: "images/slide-06.png",
    highlightX: 35,
    highlightY: 48,
    highlightW: 30,
    highlightH: 12,
    bubbleText: "Enter your company name — 'Glass AI' — and click 'Look up'.",
    bubbleSide: "right",
    canFill: true,
  },
  {
    image: "images/slide-07.png",
    highlightX: 56,
    highlightY: 84,
    highlightW: 12,
    highlightH: 8,
    bubbleText: "No conflicts found — click 'Next' to continue.",
    bubbleSide: "left",
  },
  {
    image: "images/slide-08.png",
    highlightX: 60,
    highlightY: 38,
    highlightW: 16,
    highlightH: 8,
    bubbleText: "You're in! Click 'File an application' to start your trademark filing.",
    bubbleSide: "left",
  },
];
