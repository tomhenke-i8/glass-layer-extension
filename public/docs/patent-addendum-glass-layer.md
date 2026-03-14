# PATENT ADDENDUM — Glass Layer & Additional Claims

## For Attorney Review — Merge with Main Patent Application

⚠️ DISCLAIMER: This is an AI-generated addendum intended solely as a starting point for review by a registered patent attorney. It does not constitute legal advice.

---

## PRIOR ART ASSESSMENT SUMMARY

The following prior art was identified during research. Each section below notes relevant prior art and explains how our claims differentiate.

### Key Prior Art Identified

1. **US12210592B1** — "Transparently Encapsulated AI" — Addresses transparent AI encapsulation but focuses on model transparency/explainability, NOT on a removable simplification layer over a raw autonomous engine.

2. **US12235933B2** — "Increasing Trust Formation and Reducing Oversight Costs for Autonomous Agents" — Covers trust-building for autonomous agents but uses statistical confidence models, NOT a per-task-type escalation ladder with user-verifiable audit trails and manual demotion capability.

3. **US8037150B2** — "Multiple Personas in Communications" — Covers persona switching in communications (email/messaging), NOT persona-driven behavioral/tonal adaptation over an autonomous agent engine sharing a single backend.

4. **US11170777** (Google) — "Proactive Caching of Assistant Action Content" — Covers proactive caching for voice assistants, but focuses on spoken utterance resolution, NOT visual page-context-based intent prediction using browser DOM analysis with local IndexedDB caching.

5. **ActivationKit** (HN, March 2026) — Embeddable AI tours via script tag — emerging competitor but no patent filing found. Their approach replaces manual tooltip creation; ours converts live AI coaching sessions into persistent tours AND embeds the full autonomous engine (not just tours).

6. **arxiv:2602.17913** — "Provenance-Aware Tiered Memory for Agents" — Academic paper on tiered agent memory with provenance tracking. Different architecture: they focus on preventing lossy compression; we focus on time-based expiry tiers tied to data sensitivity classification (PII vs. patterns vs. preferences).

7. **Google Jarvis / Anthropic Claude Computer Use** — Both cover browser-level AI interaction, but Google uses DOM-injection only and Anthropic uses pixel-reading only. Our hybrid approach (DOM + Vision AI + native desktop screen capture) across three unified surfaces is architecturally distinct.

8. **SAMEP Protocol** (arxiv:2507.10562) — Secure Agent Memory Exchange Protocol — Academic proposal for cross-agent memory sharing. Our system differs: we implement cross-PRODUCT (not cross-agent) behavioral memory bridging within a proprietary ecosystem, with deduplication via payload hashing.

**Conclusion**: No single prior art reference or combination covers the Glass Layer architecture (removable simplification layer with verifiable transparency). This is our strongest novel claim.

---

## ADDITIONAL SPECIFICATION SECTIONS

### Section 8. Glass Layer Architecture

The present invention introduces a novel architectural pattern referred to as the "Glass Layer" — a transparent simplification and safety layer that operates as an intermediary between the end user and the underlying raw autonomous execution engine.

The Glass Layer is distinguished from conventional user interface abstraction layers in that it satisfies three architectural invariants:

**(a) Faithful Subset Property**: Every capability exposed through the Glass Layer corresponds to an identical capability in the underlying raw engine. The Glass Layer adds no proprietary functionality that is absent from the raw engine; it exclusively simplifies, curates, and safety-gates existing engine capabilities. This can be formally verified by users through direct comparison.

**(b) Removability**: Users may, at any time, disable the Glass Layer entirely and interact directly with the raw autonomous engine (referred to herein as "Raw Engine Mode" or "OpenClaw Mode"). When the Glass Layer is removed, the user accesses the identical code paths, data structures, execution pipelines, and backend services — with no loss of functionality and no data migration required. The transition is instantaneous and reversible.

**(c) Transparency as Trust**: The ability for users to "lift the glass" and inspect the raw engine serves as a verifiable proof that the simplified interface is not a proprietary lock-in mechanism, a capability-limited facade, or a separate product. This architectural guarantee builds user trust through demonstrable transparency rather than through marketing claims alone.

The Glass Layer manifests across all three execution surfaces of the system:

- **Web Dashboard**: The Glass Layer presents curated task categories, simplified navigation labels (e.g., "My Tasks" instead of "Agent Run Queue"), conversational AI tone adaptation, and progressive disclosure of advanced features. In Raw Engine Mode, the same dashboard exposes the full agent console, raw telemetry, monospace typography, system-level terminology, and unabstracted data views.

- **Browser Extension**: The Glass Layer presents contextual coaching cards, guided step-by-step overlays, and plain-language form assistance. In Raw Engine Mode, the same extension exposes DOM analysis results, raw skill graph execution logs, and unprocessed behavioral memory captures.

- **Desktop Application**: The Glass Layer presents ambient awareness notifications and simplified voice coaching. In Raw Engine Mode, the same application exposes raw screen capture analysis, accessibility tree data, and process-level telemetry.

The Glass Layer architecture represents a fundamental departure from conventional software design patterns where "simple" and "advanced" modes are separate codebases or feature-gated tiers. In the present invention, the Glass Layer is architecturally guaranteed to be a strict subset — never a divergent branch — of the raw engine.

### Section 9. Verifiable Transparency Mode (Raw Engine Mode / OpenClaw Mode)

The system implements a Verifiable Transparency Mode that enables users to switch between the Glass Layer view and Raw Engine Mode. This mode serves dual purposes:

**(a) Trust Verification**: Users who are skeptical of autonomous AI systems can inspect the raw engine to verify that no hidden processes, undisclosed data collection, or capability restrictions exist behind the simplified interface. This addresses a fundamental trust deficit in the autonomous agent market.

**(b) Power User Access**: Advanced users and developers can operate directly with the raw engine for maximum control, debugging, and customization — without requiring a separate product, account, or license.

The transition between Glass Layer and Raw Engine Mode is implemented as a runtime configuration change — not a page reload, not a separate application, and not a feature unlock. The same React component tree, the same database connections, the same Edge Function endpoints, and the same authentication session persist across the transition. Only the presentation layer adapts:

| Aspect | Glass Layer Mode | Raw Engine Mode |
|--------|-----------------|-----------------|
| Typography | System sans-serif, readable | Monospace, dense |
| Color Palette | Warm, branded accents | High-contrast, terminal-inspired |
| Navigation Labels | "My Tasks," "Insights," "Settings" | "Agent Queue," "Telemetry," "Config" |
| AI Tone | Conversational, encouraging | Technical, precise |
| Data Presentation | Summarized, curated | Raw JSON, full telemetry |
| Logo | "Glass AI" | "GLASS // OC" |
| Sidebar Style | Soft backgrounds, rounded elements | Dark backgrounds, sharp borders |

### Section 10. Multi-Persona Behavioral Skinning Architecture

The system implements a Multi-Persona Behavioral Skinning Architecture wherein three distinct persona configurations — Personal, Professional, and Raw Engine (OpenClaw) — dynamically alter not only the visual presentation but also the behavioral characteristics of the autonomous agent system. All three personas operate over a single, shared backend engine, knowledge graph, and execution pipeline.

Each persona configuration defines:

**(a) Navigation Topology**: Different route labels, menu groupings, and feature visibility. For example, the Personal persona labels the task section "My Tasks" while the Professional persona labels it "Pipeline" and the Raw Engine persona labels it "Agent Queue."

**(b) AI Communication Tone**: The AI assistant adapts its language register, formality level, and explanation depth based on the active persona. The Personal persona uses warm, encouraging language; the Professional persona uses precise, business-oriented language; the Raw Engine persona uses technical, unabstracted language.

**(c) Visual Identity**: Each persona applies a distinct color palette, typography scale, border treatment, and information density — implemented through CSS variable overrides at the theme level rather than through separate component trees.

**(d) Feature Curation**: While all features remain accessible, the default visibility and prominence of features differ by persona. The Personal persona foregrounds the consumer task library; the Professional persona foregrounds CRM and campaign tools; the Raw Engine persona foregrounds the agent console and telemetry.

This architecture is distinguished from prior art in UI theming (e.g., US9158438B2 — "Multi-level User Interface Theming Engine") in that the persona system affects not only visual presentation but also AI behavioral characteristics, navigation semantics, and feature prioritization — all while maintaining a single underlying autonomous engine with no code branching or feature gating.

### Section 11. Product-Level Autonomy Progression (The Autonomy Dial)

Beyond the per-task-type Earned Trust escalation described in Section 4 of the main application, the system implements a product-level autonomy progression model that governs the overall relationship between the system and the user:

**(a) Companion Phase**: The system operates exclusively as an advisory companion. It observes user activity, provides contextual suggestions, and offers step-by-step guidance — but performs no actions on behalf of the user. Every click, keystroke, and navigation action is performed by the human.

**(b) Co-Pilot Phase**: The system begins executing routine, pre-approved action sequences on behalf of the user, with the user maintaining approval authority at decision points and irreversible actions. The system proactively suggests automation opportunities based on observed repetitive patterns.

**(c) Autopilot Phase**: The system executes complete task sequences autonomously for task types that have achieved sufficient trust scores. The user is notified of completed actions via an activity feed but is not required to approve individual steps.

This product-level autonomy progression is distinguished from the per-task Earned Trust system in that it governs the system's *default posture* across all interactions, not just specific task types. A user in Companion Phase will not be offered autonomous execution even for tasks with high trust scores; a user in Autopilot Phase will still encounter consent gates for task types with insufficient trust scores. The two systems operate as independent, composable trust layers.

### Section 12. Embeddable Intelligence Distribution (Glass Native)

The system implements an embeddable distribution mechanism wherein the full autonomous intelligence engine can be injected into arbitrary third-party websites via a single HTML script tag. This mechanism, referred to as "Glass Native," operates as follows:

**(a) Single-Tag Deployment**: A website owner adds a single `<script>` element referencing the system's hosted JavaScript bundle. No backend integration, API keys, or build process changes are required on the host site.

**(b) Shadow DOM Isolation**: The injected intelligence layer renders within a Shadow DOM container, ensuring complete CSS and JavaScript isolation from the host page. The injected elements cannot be affected by the host site's styles, and the host site cannot be affected by the injected elements.

**(c) White-Label Presentation**: The injected intelligence layer can be configured to display the host site's branding (colors, logo, terminology), causing it to appear as a native feature of the host site rather than a third-party overlay.

**(d) Coaching-to-Tour Persistence**: When a system administrator performs a live AI coaching session on the host site, the system can automatically convert that session into a replayable, persistent guided tour. This tour is then available to all future visitors of the host site, effectively transforming a one-time support interaction into permanent self-serve infrastructure. No manual tour authoring is required.

**(e) Centralized Management**: All tours, branding configurations, and analytics are managed from a central dashboard. Updates to tours are reflected immediately on the host site without requiring redeployment of the host application.

**(f) Distribution Model**: This mechanism enables a "Trojan Horse" distribution strategy wherein the intelligence engine is marketed to website owners as a support-cost-reducing "Guided Tour" tool. End users of the host site experience the system's AI capabilities without awareness of the underlying platform, creating organic user acquisition through demonstrated value.

### Section 13. Hybrid Zero-Integration Execution Architecture

The system implements a hybrid execution architecture that requires no API access, no backend integration, and no cooperation from target websites. This "Zero-Integration" architecture combines three complementary interaction modalities:

**(a) DOM-Level Interaction**: Via the browser extension, the system reads and manipulates the Document Object Model of target web pages, enabling precise element identification, form filling, button clicking, and content extraction. This modality provides high accuracy for well-structured web applications.

**(b) Vision-Based Interaction**: Via the desktop application's screen capture capabilities (utilizing native Rust bindings for cross-platform screen capture), the system captures screenshots of the user's active window and analyzes them using Vision AI models. This modality enables interaction with non-standard UI elements, canvas-rendered interfaces, and applications that resist DOM-based automation.

**(c) Accessibility Layer Interaction**: Via the desktop application's active window detection capabilities (window title, process name, PID enumeration), the system can identify the active application context and apply appropriate interaction strategies without requiring the target application to expose any programmatic interface.

The hybrid combination of these three modalities — DOM, Vision, and Accessibility — across two execution surfaces (browser extension and desktop application), all sharing a unified execution engine and behavioral memory backend, is architecturally distinct from prior art systems that employ only one modality (Google Jarvis: DOM-only; Anthropic Claude Computer Use: Vision-only).

### Section 14. Cross-Product Ecosystem Memory Bridge

The system implements a cross-product behavioral memory bridge that enables AI observations and user behavioral data captured in one product within a multi-product ecosystem to enrich the capabilities of autonomous agents operating in other products within the same ecosystem.

The memory bridge operates through:

**(a) Unified Memory Schema**: A shared memory table (`shared_memory`) with a standardized event schema comprising source product identifier, event type, payload, and metadata. All products in the ecosystem write to this common schema.

**(b) Payload Deduplication**: A hash-based deduplication mechanism (`payload_hash`) prevents redundant memory entries when multiple products observe the same user behavior simultaneously.

**(c) Cross-Product Enrichment**: When an autonomous agent in Product A encounters a task requiring contextual information, it queries the shared memory table for relevant observations from Products B, C, and D. For example, a form-filling agent may retrieve address data that was previously captured by a different product during an unrelated workflow.

**(d) Ecosystem Sync Protocol**: A dedicated Edge Function (`ecosystem-sync`) periodically synchronizes behavioral observations across products, ensuring eventual consistency of the shared memory layer.

### Section 15. Agent Marketplace with Browser-Level Execution

The system implements a marketplace for community-created autonomous agents that are distinguished from conventional software marketplaces in that the listed agents execute browser-level actions (DOM manipulation, page navigation, form filling) rather than API-level integrations.

The marketplace comprises:

**(a) Agent Publishing**: A wizard-guided publishing flow enables creators to define an agent's skill sequence, required permissions, pricing, and metadata. Published agents are stored as structured JSON templates.

**(b) One-Click Installation**: Users install marketplace agents with a single action. The installed agent template is instantiated within the user's existing execution engine, inheriting the user's behavioral memory, trust scores, and consent preferences.

**(c) Revenue Sharing**: Creators set prices for their agents. The platform retains a percentage (default 25%) of each transaction, with the remainder distributed to the creator.

**(d) Trust Inheritance**: Installed marketplace agents begin at Manual consent tier regardless of the installing user's trust scores for other task types, ensuring that new agent behaviors are individually vetted before escalation.

### Section 16. Proactive Intent Prediction with Local-First Architecture

The system implements a proactive intent prediction mechanism that anticipates user goals before any explicit user input, utilizing a local-first caching architecture:

**(a) Page-Context Analysis**: When a user navigates to a web page, the browser extension analyzes the page's DOM structure, URL patterns, and content signals to identify the likely user intent (e.g., navigating to an enrollment portal suggests enrollment-related goals).

**(b) Local Intent Cache**: Predicted intents are cached locally in the browser's IndexedDB storage, enabling sub-second intent suggestions without network round-trips. The cache is keyed by domain and page-type patterns.

**(c) Cloud Verification**: Cached predictions are asynchronously verified against the cloud-based behavioral memory and task template library to ensure accuracy and relevance.

**(d) Proactive Offer**: When a high-confidence intent match is detected, the system proactively offers relevant task assistance before the user explicitly requests help — e.g., "It looks like you're trying to change your 401(k) contributions. Want me to guide you through it?"

### Section 17. Multi-Agent Daily Intelligence Synthesis

The system implements an automated daily intelligence synthesis process wherein multiple specialized AI agents independently analyze a user's daily activity data and produce a unified intelligence briefing:

**(a) Specialized Agent Analysis**: The synthesis process dispatches the user's daily session data to multiple specialized AI agents, each focusing on a different analytical dimension (e.g., productivity patterns, spending anomalies, redundant subscriptions, upcoming deadlines, workflow optimization opportunities).

**(b) Consensus Aggregation**: The outputs of the specialized agents are aggregated into a single, coherent daily briefing that presents findings in order of actionable priority.

**(c) Cross-Session Pattern Detection**: The synthesis process identifies patterns that span multiple sessions and days — such as recurring workflows that could be automated, or gradual behavioral shifts that indicate changing priorities.

**(d) Suggested Automations**: Based on detected patterns, the synthesis process generates specific automation suggestions that the user can activate with a single action, directly converting intelligence into executable agent tasks.

### Section 18. Memory Tiering with Sensitivity-Based Expiration

The system implements a tiered behavioral memory architecture wherein captured user data is automatically classified by sensitivity level and assigned corresponding retention periods:

**(a) Sensitivity Classification**: Captured data is classified into sensitivity tiers including, but not limited to: high-sensitivity (one-time passwords, Social Security numbers, financial credentials) with short retention; medium-sensitivity (form field values, login patterns) with moderate retention; and low-sensitivity (workflow sequences, navigation patterns, preferences) with extended retention.

**(b) Automatic Expiration**: Each memory entry is assigned an expiration timestamp based on its sensitivity classification. Expired entries are automatically purged from the system.

**(c) Monthly Rollup Summarization**: Before expiration of raw behavioral observations, the system automatically generates semantic summary records (`memory_summaries`) that capture aggregate patterns, key entities, visit frequencies, and data type distributions — compressing potentially thousands of raw observations into concise intelligence artifacts that persist beyond the raw data's expiration.

**(d) PII Masking Pipeline**: A dedicated processing pipeline (`redact-pii`) automatically detects and masks personally identifiable information in behavioral memory entries, enabling the system to retain useful workflow patterns while removing sensitive personal data.

**(e) HIPAA-Compliant Mode**: The system supports a configurable HIPAA-compliant mode wherein all behavioral memory processing adheres to healthcare data handling requirements, including enhanced encryption, restricted access controls, and audit logging of all data access events.

### Section 19. Outcome-Centric Interaction Paradigm

The system implements an outcome-centric interaction paradigm wherein the user's sole required input is a description of a desired end-state — not a selection of tools, not a configuration of parameters, and not a specification of execution steps. The system autonomously:

**(a) Selects the Appropriate Execution Surface**: Based on the nature of the desired outcome, the system determines whether execution should occur via the web dashboard (for content generation), the browser extension (for web-based actions), or the desktop application (for system-level tasks) — or a combination of surfaces for complex multi-step outcomes.

**(b) Selects the Appropriate AI Model Tier**: Based on the complexity and quality requirements of the desired outcome, the system selects from available AI model tiers (fast, standard, premium) without requiring user specification.

**(c) Selects the Appropriate Skill Sequence**: Based on the structured task specification derived from the user's natural language goal, the system composes a sequence from its 42+ skill graph without requiring the user to understand or specify individual skills.

**(d) Determines Output Format**: Based on the nature of the desired outcome, the system determines the appropriate output format (micro-site, document, video, workflow, or combination) without requiring explicit user selection.

This paradigm is distinguished from conventional tool-selection and workflow-builder approaches in that the user never interacts with the system's capabilities as discrete tools. The user interacts exclusively with outcomes.

---

## ADDITIONAL CLAIMS

### Independent Claim (Glass Layer)

20. A computer-implemented system for providing a removable simplification layer over an autonomous execution engine, comprising:

    (a) an autonomous execution engine configured to receive task specifications and execute autonomous actions via a skill graph;

    (b) a simplification layer ("Glass Layer") configured to:
        (i) present a curated subset of the autonomous execution engine's capabilities through a simplified user interface;
        (ii) adapt navigation labels, AI communication tone, visual presentation, and feature visibility based on an active persona configuration; and
        (iii) satisfy a faithful subset property wherein every capability exposed through the simplification layer corresponds to an identical capability in the underlying autonomous execution engine;

    (c) a verifiable transparency mechanism configured to:
        (i) enable a user to disable the simplification layer at runtime without page reload, session interruption, or data migration; and
        (ii) upon disabling the simplification layer, expose the identical code paths, data structures, execution pipelines, and backend services of the autonomous execution engine in a raw engine view; and

    (d) a multi-persona behavioral skinning system configured to dynamically alter navigation topology, AI communication tone, visual identity, and feature curation based on a user-selected persona, wherein all personas operate over a single shared backend engine and knowledge graph.

### Independent Claim (Embeddable Intelligence Distribution)

21. A computer-implemented method for distributing an autonomous intelligence engine to third-party websites, the method comprising:

    (a) injecting, via a single HTML script tag added to a host website, a JavaScript bundle containing an autonomous intelligence engine into the host website's runtime environment;

    (b) rendering the injected intelligence engine within a Shadow DOM container to achieve complete CSS and JavaScript isolation from the host website;

    (c) configuring the injected intelligence engine to display the host website's branding, causing the intelligence engine to appear as a native feature of the host website;

    (d) converting a live AI coaching session performed on the host website into a replayable, persistent guided tour available to subsequent visitors of the host website without manual tour authoring; and

    (e) managing all tours, branding configurations, and analytics from a centralized dashboard, wherein updates are reflected on the host website without redeployment of the host application.

### Independent Claim (Hybrid Zero-Integration Execution)

22. A computer-implemented system for executing autonomous actions on arbitrary digital interfaces without API access or cooperation from target applications, comprising:

    (a) a DOM-level interaction module configured to read and manipulate Document Object Model elements of target web pages via a browser extension;

    (b) a vision-based interaction module configured to capture screenshots of a user's active window via native desktop application screen capture and analyze captured images using Vision AI models; and

    (c) an accessibility layer interaction module configured to detect active window context including window title, process name, and process identifier;

    wherein the DOM-level interaction module, vision-based interaction module, and accessibility layer interaction module share a unified execution engine and behavioral memory backend, and the system dynamically selects the appropriate interaction modality based on the characteristics of the target interface.

### Dependent Claims

23. The system of claim 20, wherein the multi-persona behavioral skinning system comprises at least three persona configurations: a Personal persona emphasizing consumer life tasks, a Professional persona emphasizing business workflows, and a Raw Engine persona exposing full autonomous engine telemetry and unabstracted data views.

24. The system of claim 20, further comprising a product-level autonomy progression model governing the system's default interaction posture across all task types, said model comprising a Companion phase (advisory only, no autonomous actions), a Co-Pilot phase (autonomous execution of routine steps with human approval at decision points), and an Autopilot phase (full autonomous execution with activity-feed notification), wherein the product-level autonomy progression operates as an independent, composable trust layer alongside the per-task-type trust escalation system.

25. The method of claim 21, wherein injecting the JavaScript bundle further comprises establishing a bidirectional communication channel between the injected intelligence engine and the centralized dashboard for real-time analytics reporting including tour engagement rates, step completion rates, and user interaction patterns.

26. The system of claim 22, further comprising a cross-product ecosystem memory bridge configured to:
    (a) store behavioral observations from multiple products within a multi-product ecosystem in a shared memory table with a standardized event schema;
    (b) deduplicate redundant memory entries via hash-based payload comparison; and
    (c) enable autonomous agents operating in one product to query behavioral observations captured by other products within the ecosystem.

27. The system of claim 1, further comprising an agent marketplace configured to:
    (a) enable community creators to publish autonomous agent templates comprising skill sequences, permission requirements, and pricing;
    (b) enable users to install published agent templates with a single action, wherein installed agents inherit the user's execution engine and behavioral memory but begin at Manual consent tier; and
    (c) distribute revenue from paid agent installations between the creator and the platform.

28. The system of claim 1, further comprising a proactive intent prediction mechanism configured to:
    (a) analyze a target web page's DOM structure, URL patterns, and content signals to predict user intent before explicit user input;
    (b) cache predicted intents in local browser storage for sub-second suggestion delivery; and
    (c) proactively offer relevant task assistance when a high-confidence intent match is detected.

29. The system of claim 1, further comprising a multi-agent daily intelligence synthesis process configured to:
    (a) dispatch a user's daily activity data to multiple specialized AI agents, each analyzing a different dimension;
    (b) aggregate specialized agent outputs into a unified daily intelligence briefing; and
    (c) generate specific automation suggestions from detected cross-session patterns.

30. The system of claim 10, wherein the behavioral memory and intelligence layer further implements a sensitivity-based memory tiering system configured to:
    (a) classify captured data by sensitivity level and assign corresponding retention periods;
    (b) generate semantic summary records from raw behavioral observations before expiration, compressing observations into persistent intelligence artifacts; and
    (c) apply automatic PII masking via a dedicated processing pipeline.

31. The system of claim 1, wherein the system implements an outcome-centric interaction paradigm wherein the user's sole required input is a natural language description of a desired end-state, and the system autonomously selects the appropriate execution surface, AI model tier, skill sequence, and output format without requiring user specification of any intermediate tools or parameters.

---

## SECTION 20. Native Desktop AI Overlay Architecture

The present invention further comprises a native desktop companion application that extends the autonomous execution engine beyond browser environments to operate across the user's entire operating system surface. The desktop companion implements a novel "Vision-to-Overlay" closed-loop guidance architecture comprising:

**(a) System-Wide Screen Capture with Context Attribution**: A native Rust module (utilizing `xcap` crate) captures full-screen pixel data and encodes it as base64 PNG. Simultaneously, a separate native module (`active_win_pos_rs`) enumerates the currently focused window, extracting the window title, process path, and process ID (PID). These two data streams — raw pixels and application context — are fused before transmission to the Vision AI analysis layer, enabling application-aware guidance that differs from generic screenshot analysis by understanding *which application* the user is operating within.

**(b) Transparent Click-Through Overlay Projection**: A second native window, configured as always-on-top, transparent, decoration-less, and click-through (via `set_ignore_cursor_events(true)`), renders AI guidance elements directly over the user's active applications without intercepting user input. The overlay supports multiple primitive types including:
- Spotlight masks (SVG-based dimming with rectangular cutouts)
- Pulsing ring highlights with CSS animations
- Directional bouncing arrows
- Numbered step dots with ripple effects
- Contextual tooltip cards with step badges
- Full-screen guidance banners

These overlay elements are driven by inter-process communication (IPC) events from the main application window, enabling the AI engine running in the web layer to project guidance onto the native desktop surface. This constitutes a novel bridge between web-based AI reasoning and native OS-level visual output.

**(c) Closed-Loop Verification Cycle**: The system implements an iterative guidance loop: Observe (screen capture) → Analyze (Vision AI) → Guide (overlay projection) → Verify (re-capture to confirm outcome). Users may explicitly invoke "Retry — Didn't Work" to re-analyze with context that the previous guidance failed, or "Alternative Path" to request a completely different approach. This feedback loop enables self-correcting guidance without requiring the user to reformulate their original intent.

**(d) Clipboard Intelligence with Source Attribution**: A native Rust thread polls the system clipboard at configurable intervals (default: 2 seconds). Each clipboard change event is enriched with the active window title at the moment of copy, creating a provenance chain that links clipboard content to its source application. The history (capped at 50 entries) is exposed to the AI engine for contextual reasoning — e.g., recognizing that a user copied a URL from a browser and is now pasting it into a terminal.

**(e) Cross-Surface Session Continuity**: Desktop coaching sessions are persisted to the same cloud database as browser-based coaching sessions, using a unified `coaching_sessions` schema with a `desktop://` URL prefix convention. This enables unified reporting, behavioral pattern analysis, and trust score accumulation across browser and desktop surfaces without requiring separate data models or migration.

**(f) Local File System Intelligence**: The desktop companion includes a recursive file scanner that traverses user-specified directories, filters by configurable file extensions, and transmits file contents to cloud-based AI indexing functions. The scanner enforces safety boundaries (maximum 50 files, 50KB per file, 5 directory levels, exclusion of hidden directories and `node_modules`/`target`), enabling the AI to reason about the user's local project files without persistent local storage of analyzed content.

### Section 21. Global Hotkey Invocation Architecture

The desktop companion registers a system-wide keyboard shortcut (Ctrl+G / Cmd+G) that toggles the AI companion window from any application context. Unlike conventional application shortcuts that only function when the application is focused, this global hotkey intercepts keystrokes at the OS level and performs visibility toggling logic: if the Glass AI window is visible and focused, it hides; otherwise, it shows and captures focus. This enables "summon on demand" interaction where the AI companion can be invoked from within any application without Alt-Tab switching or taskbar interaction.

### Section 22. System Tray Persistent Presence

The desktop companion maintains a persistent system tray icon with a context menu offering:
- Quick window summon ("Show Glass AI")
- Companion mode toggle (emits IPC events to the web-based React layer)
- On-demand report generation trigger
- Application exit

The tray icon serves as an ambient indicator of AI companion availability and enables mode switching without opening the main window.

---

## ADDITIONAL CLAIMS — Desktop Native Execution

### Claim 32 (Dependent on Claim 22)

32. The system of claim 22, further comprising a native desktop companion application configured to:
    (a) capture full-screen pixel data using a native system-level screen capture module operating outside of any browser sandbox;
    (b) simultaneously detect the currently focused application window, extracting at minimum the window title and process identifier;
    (c) transmit the fused pixel-and-context data to a cloud-based Vision AI analysis service;
    (d) receive natural language guidance from said analysis service; and
    (e) project the received guidance onto a transparent, always-on-top, click-through overlay window that renders directly over the user's active application without intercepting mouse or keyboard input.

### Claim 33 (Dependent on Claim 32)

33. The system of claim 32, wherein the overlay window implements a closed-loop verification cycle comprising:
    (a) an initial screen capture and analysis producing first guidance;
    (b) a "retry" mode wherein the system re-captures the screen with additional context indicating that the previous guidance did not achieve the desired outcome, prompting the analysis service to generate different, more specific instructions; and
    (c) an "alternative path" mode wherein the system explicitly requests a fundamentally different approach to achieving the same user-stated goal, incorporating the previous guidance as a negative constraint.

### Claim 34 (Dependent on Claim 32)

34. The system of claim 32, further comprising a clipboard intelligence module configured to:
    (a) poll the operating system clipboard at configurable intervals from a native thread operating independently of the browser runtime;
    (b) attribute each clipboard change to a source application by detecting the active window at the moment of content change;
    (c) maintain a bounded history of clipboard entries with source attribution and timestamps; and
    (d) expose said history to the AI reasoning engine for cross-application contextual inference.

### Claim 35 (Independent — Cross-Surface Session Unification)

35. A computer-implemented method for unifying AI coaching sessions across heterogeneous execution surfaces, the method comprising:
    (a) storing browser-based coaching sessions with web URLs as session identifiers;
    (b) storing native desktop coaching sessions with synthetic protocol-prefixed identifiers (e.g., `desktop://[process_name]`) in an identical database schema;
    (c) computing unified behavioral analytics, trust scores, and pattern recognition across both browser and desktop sessions without requiring data transformation or schema migration; and
    (d) presenting a single consolidated session history to the user regardless of the originating execution surface.

### Claim 36 (Dependent on Claim 32)

36. The system of claim 32, further comprising a global hotkey invocation mechanism configured to:
    (a) register a system-wide keyboard shortcut at the operating system level that intercepts key events regardless of which application currently holds input focus;
    (b) upon activation, determine whether the AI companion window is currently visible and focused;
    (c) if visible and focused, hide the companion window to return the user to their prior application context; and
    (d) if hidden or unfocused, show the companion window and capture input focus — thereby enabling instantaneous AI companion invocation from within any application without requiring window management operations.

---

## ADDITIONAL FIGURES TO COMMISSION

- **FIG. 8** — Glass Layer architecture diagram showing the simplification layer over the raw engine, with the "lift the glass" transition mechanism.

- **FIG. 9** — Three-persona comparison showing identical backend with different presentation configurations (Personal / Professional / OpenClaw).

- **FIG. 10** — Glass Native distribution diagram showing script tag injection, Shadow DOM isolation, and coaching-to-tour conversion flow.

- **FIG. 11** — Hybrid execution architecture showing DOM, Vision, and Accessibility modalities converging on the unified execution engine.

- **FIG. 12** — Cross-product ecosystem memory bridge showing shared memory table with multi-product data flow.

- **FIG. 13** — Memory tiering diagram showing sensitivity classification, expiration timelines, and monthly rollup summarization.

- **FIG. 14** — Outcome-centric interaction paradigm showing user end-state input flowing through autonomous surface/model/skill/format selection.

- **FIG. 15** — Desktop Vision-to-Overlay closed-loop architecture: Screen Capture (Rust/xcap) → Context Attribution (active window PID) → Vision AI Analysis → Transparent Overlay Projection → Re-Capture Verification.

- **FIG. 16** — Transparent click-through overlay element types: spotlight mask, pulsing ring, bouncing arrow, numbered dot, tooltip card, guidance banner — all rendered as always-on-top, pointer-events-none native window.

- **FIG. 17** — Clipboard intelligence source attribution flow: clipboard poll → active window detection → source-attributed entry → AI contextual reasoning.

- **FIG. 18** — Cross-surface session unification: browser sessions (https://) and desktop sessions (desktop://) stored in identical schema with unified analytics.

---

## ATTORNEY NOTES FOR ADDENDUM

1. **Highest Priority Claims**: Claims 20 (Glass Layer) and 22 (Hybrid Zero-Integration) have the least prior art overlap and should be prioritized for prosecution.

2. **Time-Sensitive**: Claim 21 (Embeddable Distribution / Glass Native) — ActivationKit appeared on Hacker News in March 2026 with similar script-tag-based AI tour injection. File promptly.

3. **Prior Art Differentiation Strategy**: The key differentiator across all claims is the *unified engine* principle — the same autonomous engine powers all surfaces, all personas, all distribution mechanisms. This should be emphasized throughout prosecution.

4. **Trade Secret Consideration**: The specific algorithms for sensitivity-based memory classification (Claim 30) and proactive intent prediction confidence scoring (Claim 28) may be better protected as trade secrets rather than disclosed in patent claims. Discuss with inventor.

5. **Claim 20 (Glass Layer) is novel**: No identified prior art covers the specific combination of (a) a removable simplification layer, (b) over an autonomous execution engine, (c) with verifiable transparency guaranteeing faithful subset property. This appears to be genuinely novel and non-obvious.

6. **NEW — Desktop Claims (32–36)**: The Tauri-based desktop companion introduces several patent-worthy innovations. **Claim 32** (Vision-to-Overlay closed loop) is strong — the combination of native screen capture + active window attribution + transparent click-through overlay projection is architecturally distinct from both Google Jarvis (browser-only DOM injection) and Anthropic Computer Use (pixel-reading without overlay projection). Neither prior art projects guidance back onto a transparent native overlay.

7. **NEW — Claim 34 (Clipboard Intelligence)**: Source-attributed clipboard monitoring with AI reasoning is novel. Standard clipboard managers store text; our system attributes each entry to a source application and feeds the provenance chain into an AI reasoning engine for cross-application contextual inference.

8. **NEW — Claim 35 (Cross-Surface Unification)**: The `desktop://` synthetic protocol prefix for session unification is a simple but defensible implementation detail. Consider whether to claim broadly (unified sessions across heterogeneous surfaces) or narrowly (the specific protocol-prefix convention).

9. **NEW — Filing Strategy Impact**: Claims 32–36 strengthen **Application D (Hybrid Execution)** from the attorney brief. The desktop overlay mechanism is the physical manifestation of the "hybrid execution" concept — it demonstrates that the system isn't just theoretically multi-surface, but has working native OS integration with a novel output modality (transparent overlay projection).
