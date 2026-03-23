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
    // Page 1: Patent Center home — highlight "Obtain Patent Center account"
    image: "images/slide-01.png",
    highlightX: 28,
    highlightY: 62,
    highlightW: 22,
    highlightH: 8,
    bubbleText: "Click 'Obtain Patent Center account' to start your registration.",
    bubbleSide: "right",
  },
  {
    // Page 2: MyUSPTO sign-in / account type — highlight "Create a USPTO.gov account"
    image: "images/slide-02.png",
    highlightX: 28,
    highlightY: 56,
    highlightW: 28,
    highlightH: 6,
    bubbleText: "Choose 'Create a USPTO.gov account' if this is your first time.",
    bubbleSide: "right",
  },
  {
    // Page 3: Registration form — highlight the form fields area
    image: "images/slide-03.png",
    highlightX: 36,
    highlightY: 50,
    highlightW: 30,
    highlightH: 30,
    bubbleText: "Fill out the registration form. I can fill this for you if you'd like.",
    bubbleSide: "right",
    canFill: true,
  },
  {
    // Page 4: Account details — highlight "Next" button area
    image: "images/slide-04.png",
    highlightX: 55,
    highlightY: 82,
    highlightW: 10,
    highlightH: 6,
    bubbleText: "Click 'Next' to proceed to identity verification.",
    bubbleSide: "left",
  },
  {
    // Page 5: ID Verification — highlight ID.me verification section
    image: "images/slide-05.png",
    highlightX: 55,
    highlightY: 50,
    highlightW: 30,
    highlightH: 14,
    bubbleText: "Verify your identity through ID.me — takes about 15 minutes.",
    bubbleSide: "left",
  },
  {
    // Page 6: Personal info — highlight the name fields being filled
    image: "images/slide-06.png",
    highlightX: 62,
    highlightY: 55,
    highlightW: 22,
    highlightH: 30,
    bubbleText: "Enter your name — TOM LAWRENCE HENKE. I can fill this for you.",
    bubbleSide: "left",
    canFill: true,
  },
  {
    // Page 7: Account settings confirmed — highlight personal info section
    image: "images/slide-07.png",
    highlightX: 55,
    highlightY: 35,
    highlightW: 30,
    highlightH: 22,
    bubbleText: "Your personal information is confirmed. Looking good!",
    bubbleSide: "left",
  },
  {
    // Page 8: MyUSPTO dashboard — highlight "File an application"
    image: "images/slide-08.png",
    highlightX: 60,
    highlightY: 60,
    highlightW: 18,
    highlightH: 8,
    bubbleText: "You're in! Click 'File an application' to start your trademark filing.",
    bubbleSide: "left",
  },
];
