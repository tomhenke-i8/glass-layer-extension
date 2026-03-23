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
    // Target: "Obtain Patent Center account" card with person icon (bottom-left)
    // Measured: card spans roughly x=12–30%, y=60–72%
    image: "images/slide-01.png",
    highlightX: 21,
    highlightY: 66,
    highlightW: 18,
    highlightH: 12,
    bubbleText: "Click 'Obtain Patent Center account' to start your registration.",
    bubbleSide: "right",
  },
  {
    // Page 2: MyUSPTO — three blue buttons
    // Target: "Create a USPTO.gov account" button (center of three)
    // Measured: button at roughly x=36–50%, y=61–65%
    image: "images/slide-02.png",
    highlightX: 43,
    highlightY: 63,
    highlightW: 14,
    highlightH: 4,
    bubbleText: "Choose 'Create a USPTO.gov account' — this sets up your new account.",
    bubbleSide: "right",
  },
  {
    // Page 3: "Create a USPTO.gov account" registration form
    // Target: Form fields area (Email, Title, First name, Middle name, Last name, Phone)
    // Measured: form fields span x=8–40%, y=25–90%
    image: "images/slide-03.png",
    highlightX: 24,
    highlightY: 52,
    highlightW: 30,
    highlightH: 55,
    bubbleText: "Fill out the registration form. I can fill this for you if you'd like.",
    bubbleSide: "right",
    canFill: true,
  },
  {
    // Page 4: Account details — Sign in tab, email shown
    // Target: "Next" button (bottom-right corner)
    // Measured: "Next" button at x≈87%, y≈83%
    image: "images/slide-04.png",
    highlightX: 87,
    highlightY: 83,
    highlightW: 5,
    highlightH: 4,
    bubbleText: "Click 'Next' to proceed to identity verification.",
    bubbleSide: "left",
  },
  {
    // Page 5: ID Verification — shows "Verify with ID.me" + "You are ID.me verified"
    // Target: "Next" button (bottom-right)
    // Measured: "Next" at x≈86%, y≈80%
    image: "images/slide-05.png",
    highlightX: 86,
    highlightY: 80,
    highlightW: 5,
    highlightH: 4,
    bubbleText: "You're ID.me verified — click 'Next' to continue.",
    bubbleSide: "left",
  },
  {
    // Page 6: Personal information — Company name "Glass AI" + "Look up" button
    // Target: Company name field with "Glass AI" and blue "Look up" button
    // Measured: field+button at x≈38%, y≈38%, "Look up" button at x≈52%
    image: "images/slide-06.png",
    highlightX: 42,
    highlightY: 38,
    highlightW: 24,
    highlightH: 7,
    bubbleText: "Enter your company name — 'Glass AI' — and click 'Look up'.",
    bubbleSide: "right",
    canFill: true,
  },
  {
    // Page 7: Personal information confirmed — TOM LAWRENCE HENKE filled in
    // Target: The filled name fields (First: TOM, Middle: LAWRENCE, Last: HENKE)
    // Measured: fields at x≈40%, y≈45–70%
    image: "images/slide-07.png",
    highlightX: 42,
    highlightY: 55,
    highlightW: 22,
    highlightH: 35,
    bubbleText: "Your personal information is confirmed. Looking good!",
    bubbleSide: "right",
  },
  {
    // Page 8: MyUSPTO Dashboard — TRADEMARK FORM FINDER section
    // Target: "File an application" link (first item in the form finder list)
    // Measured: "File an application" text at x≈20%, y≈62%
    image: "images/slide-08.png",
    highlightX: 21,
    highlightY: 62,
    highlightW: 12,
    highlightH: 4,
    bubbleText: "You're in! Click 'File an application' to start your trademark filing.",
    bubbleSide: "right",
  },
];
