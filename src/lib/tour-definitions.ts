/**
 * Glass AI Product Tour Definitions
 * Scripted walkthrough stops with highlights, pause points, and the style capture capstone.
 */

export interface TourStop {
  id: string;
  /** Chat message from Glass AI for this stop */
  message: string;
  /** Elements to highlight on the page (text match or selector) */
  highlights?: Array<{ text?: string; selector?: string; label: string; description?: string }>;
  /** Route to navigate to before showing this stop */
  route?: string;
  /** If true, show a pause checkpoint after this stop */
  pauseAfter?: boolean;
  /** Summary text for the pause checkpoint */
  pauseSummary?: string;
  /** Special stop type */
  type?: "normal" | "choice" | "extension_upsell" | "style_capture" | "style_capture_mock";
  /** Choices for "choice" type stops */
  choices?: Array<{ label: string; icon: string; skipToStop?: string }>;
}

export interface TourDefinition {
  id: string;
  title: string;
  description: string;
  stops: TourStop[];
}

export const GLASS_PRODUCT_TOUR: TourDefinition = {
  id: "glass-product-tour",
  title: "Show Me What Glass Can Do",
  description: "A guided walkthrough of Glass AI's capabilities",
  stops: [
    // Stop 1: Welcome + category choice
    {
      id: "welcome",
      type: "choice",
      message: "Welcome! 👋 I'm going to show you what makes Glass AI different from anything else out there. Let's start with what interests you most:",
      choices: [
        { label: "AI Tasks & Building", icon: "🛠️" },
        { label: "Smart Guidance", icon: "🧭" },
        { label: "Show me everything!", icon: "✨" },
      ],
    },

    // Stop 2: Task Workspace
    {
      id: "task-workspace",
      route: "/dashboard",
      message: "This is your **Task Workspace** — the command center. Unlike other AI tools that just chat, Glass AI *does things*. Every task here is an executable mini-program, not just a conversation.",
      highlights: [
        { selector: "[data-tour='task-workspace'], .task-workspace, [class*='task']", label: "Task Workspace", description: "Launch AI tasks that actually execute — not just chat responses" },
      ],
    },

    // Stop 3: Chat / AI Engine
    {
      id: "ai-chat",
      route: "/chat",
      message: "The AI engine understands three types of requests:\n\n🛠️ **Build** — I create things for you right here\n🧭 **Guide** — I walk you step-by-step through any website\n💡 **Answer** — I explain anything in plain English\n\nI figure out which one you need automatically.",
      highlights: [
        { selector: "input[placeholder], textarea", label: "Smart Input", description: "Type or speak — I detect your intent and route to Build, Guide, or Answer" },
      ],
    },

    // ── Pause checkpoint 1 ──
    {
      id: "pause-1",
      message: "**Quick recap:** You've seen the Task Workspace and the three-lane AI engine. Glass AI isn't just a chatbot — it's an action engine that builds, guides, and answers.",
      pauseAfter: true,
      pauseSummary: "✅ Task Workspace — executable AI tasks\n✅ Three-Lane AI — Build, Guide, Answer\n\nReady to see the guidance system in action?",
    },

    // Stop 4: Visual Guidance demo
    {
      id: "visual-guidance",
      route: "/dashboard",
      message: "Here's where it gets interesting. When you ask me to guide you through something, I don't just give you instructions — I **highlight the exact elements** on the page with prismatic rings, so you never get lost.\n\nWatch — I'll highlight a few things on this page right now. 👆",
      highlights: [
        { selector: "nav a, header a, [class*='nav']", label: "Navigation", description: "Glass highlights exactly what to click — no guessing" },
        { selector: "button[class*='primary'], a[class*='primary']", label: "Action Buttons", description: "Every step is visually guided with attention-grabbing highlights" },
      ],
    },

    // Stop 5: Cross-web guidance concept
    {
      id: "cross-web",
      message: "And here's the thing that blows people's minds: **this doesn't just work inside Glass AI**. With the browser extension, I can guide you on *any website* — your bank, the IRS, healthcare portals, government forms — anywhere.\n\nI literally follow you across the web and highlight what to click.",
    },

    // ── Pause checkpoint 2 ──
    {
      id: "pause-2",
      message: "**So far:** Task engine + Visual guidance that works on any website. You're getting the picture — Glass AI is a universal assistant, not just another chatbot.",
      pauseAfter: true,
      pauseSummary: "✅ Visual Guidance — prismatic highlights on any element\n✅ Cross-Web — works on ANY website with the extension\n\nNow for the really cool part...",
    },

    // Stop 6: Extension upsell + style capture
    {
      id: "extension-upsell",
      type: "extension_upsell",
      message: "Want to see something **really** cool? 🔥\n\nWith the Glass AI extension, I can do something no other AI can: **you visit any website, click on things you like** — a color, a layout, a font — and I capture them. Then we come back here and I **build a page inspired by your picks.**\n\nIt's like having a designer who reads your mind.",
    },

    // Stop 7a: Style capture (extension installed)
    {
      id: "style-capture",
      type: "style_capture",
      message: "Awesome — let's do this! 🎨\n\nPaste a website URL you love the look of. I'll open it, and you click on 2-3 things that catch your eye. I'll capture the colors, fonts, and layout style, then build something inspired by it right here.",
    },

    // Stop 7b: Style capture mock (no extension)
    {
      id: "style-capture-mock",
      type: "style_capture_mock",
      message: "No worries! Let me show you what this looks like in action. 🎬\n\nHere's a demo: imagine you visited **stripe.com** and clicked on their hero gradient, their clean sans-serif font, and their card layout. Glass AI would capture all of that and build you a page with:\n\n🎨 **Colors:** Deep indigo → purple gradient\n✏️ **Typography:** Clean geometric sans-serif\n📐 **Layout:** Card-based with generous whitespace\n\nWith the extension installed, you'd do this live on *any* website. It's like Pinterest meets a website builder — but powered by AI.",
    },

    // Stop 8: Closing
    {
      id: "closing",
      message: "That's Glass AI in a nutshell:\n\n🛠️ **Build** things with AI tasks\n🧭 **Guide** you visually on any website\n💡 **Answer** anything in plain English\n🎨 **Capture** design inspiration from anywhere\n\nAnd we're just getting started. What would you like to try first?",
      highlights: [
        { selector: "input[placeholder], textarea", label: "Try it!", description: "Ask me to build something, guide you somewhere, or explain anything" },
      ],
    },
  ],
};
