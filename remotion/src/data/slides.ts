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
    // Page 1: Patent Center home
    // Target: "Obtain Patent Center account" card (OCR: "Obtain" at 16.8%,66.8%)
    image: "images/slide-01.png",
    highlightX: 22,
    highlightY: 67,
    highlightW: 16,
    highlightH: 4,
    bubbleText: "Here we go — click 'Obtain Patent Center account' right here.",
    bubbleSide: "right",
  },
  {
    // Page 2: MyUSPTO — "Create a USPTO.gov account" button
    // OCR: "Create" at 38.6%,62.4%, "account" at 47.5%,62.4%
    image: "images/slide-02.png",
    highlightX: 43,
    highlightY: 62,
    highlightW: 14,
    highlightH: 3,
    bubbleText: "Now choose 'Create a USPTO.gov account' — this one sets up your new login.",
    bubbleSide: "right",
  },
  {
    // Page 3: Registration form
    // OCR: "Create" at 15%,22.7%, Email at 12.8%,34.2%, First at 12.7%,52.6%, Last at 12.6%,71.1%
    image: "images/slide-03.png",
    highlightX: 22,
    highlightY: 50,
    highlightW: 26,
    highlightH: 50,
    bubbleText: "Fill in your info here. Want me to fill this out for you?",
    bubbleSide: "right",
    canFill: true,
  },
  {
    // Page 4: Account details — Sign in tab
    // "Next" button bottom-right — not in OCR, estimated ~88%,83%
    image: "images/slide-04.png",
    highlightX: 88,
    highlightY: 83,
    highlightW: 6,
    highlightH: 4,
    bubbleText: "Looks good — hit 'Next' down here to keep going.",
    bubbleSide: "left",
  },
  {
    // Page 5: ID Verification — "You are ID.me verified" + Next
    // OCR: "verify" at 27.6%,50.2%, "ID.me" at 26.9%,58.1%
    image: "images/slide-05.png",
    highlightX: 87,
    highlightY: 80,
    highlightW: 6,
    highlightH: 4,
    bubbleText: "You're verified! Click 'Next' to continue.",
    bubbleSide: "left",
  },
  {
    // Page 6: Personal info — Company name field + Look up
    // Need to find "Look up" button — checking OCR area around company fields
    image: "images/slide-06.png",
    highlightX: 40,
    highlightY: 44,
    highlightW: 22,
    highlightH: 6,
    bubbleText: "Enter your company name and click 'Look up'. I can handle this part.",
    bubbleSide: "right",
    canFill: true,
  },
  {
    // Page 7: Personal info confirmed — Name fields filled
    // OCR: "First" at 28.3%,46.4%, "Last" at 28.3%,64.9%
    image: "images/slide-07.png",
    highlightX: 35,
    highlightY: 55,
    highlightW: 20,
    highlightH: 30,
    bubbleText: "Your info's all confirmed — looking good!",
    bubbleSide: "right",
  },
  {
    // Page 8: MyUSPTO Dashboard — "File an application"
    // OCR: "File" at 17.5%,65.5%, "application" at 21.7%,65.7%
    image: "images/slide-08.png",
    highlightX: 20,
    highlightY: 66,
    highlightW: 10,
    highlightH: 3,
    bubbleText: "You're in! Click 'File an application' to start your trademark filing.",
    bubbleSide: "right",
  },
];
