# External Task Integration Guide for Glass AI

## Overview

Glass AI acts as the **orchestration layer** — it discovers, surfaces, and chains tasks. External projects act as **specialized tool builders** that provide the actual functionality.

This guide defines the contract that external projects must follow so Glass AI can seamlessly integrate their tools.

---

## Architecture

```
┌─────────────────────┐     ┌──────────────────────┐
│     Glass AI        │     │   External Project    │
│  (Orchestrator)     │────▶│  (Specialized Tool)   │
│                     │     │                       │
│  • Task discovery   │     │  • Domain-specific UI │
│  • Intake & context │     │  • Processing logic   │
│  • Task chaining    │     │  • Output generation  │
│  • CRM sync         │◀────│  • Results via        │
│  • Projects hub     │     │    postMessage/URL    │
└─────────────────────┘     └──────────────────────┘
```

## How It Works

1. **Registration**: Each tool is registered in Glass AI's `external-task-manifest.ts` with metadata, inputs, outputs, and launch configuration.

2. **Discovery**: Users find external tools in the Glass AI task library alongside native tasks. External tasks show an "External" badge.

3. **Intake**: Glass AI collects required inputs (defined in the manifest) via its pre-launch brief UI before launching the tool.

4. **Launch**: Glass AI opens the external tool via iframe or new tab, passing context via URL params.

5. **Output Return** (optional): The external tool can post results back to Glass AI via `window.postMessage` for chaining.

---

## Task Manifest Schema

Every external tool must be described by this contract:

```typescript
interface ExternalTaskManifest {
  id: string;              // Unique ID (prefix with "ext-")
  label: string;           // Display name
  icon: string;            // Lucide icon name
  description: string;     // One-line description
  category: string;        // "Productivity" | "Marketing" | "Research" | "Creative"
  personas: string;        // "personal" | "professional" | "both"
  premium?: boolean;       // Requires paid tier
  
  integration: {
    sourceProject: string; // Project name
    toolUrl: string;       // Full URL to the tool
    launchMode: string;    // "iframe" | "tab"
    contextParams?: string[];  // URL params to pass
    returnsOutput?: boolean;   // Posts results back?
    outputFormat?: string;     // "markdown" | "json" | "pdf_url"
  };
  
  inputs: {
    required: Array<{
      key: string;
      label: string;
      placeholder: string;
      type: "text" | "url" | "textarea" | "select";
    }>;
    optional?: Array<{ ... }>;
  };
  
  outputs: {
    deliverables: string[];   // What the tool produces
    chainable: boolean;       // Can chain to another task?
    suggestedNextTasks?: string[];
  };
}
```

---

## Returning Results to Glass AI

If your tool should post results back for chaining:

```javascript
// In your external tool, when work is complete:
window.parent.postMessage({
  type: "glass-ai-task-result",
  taskId: "ext-your-task-id",
  status: "complete",
  output: {
    format: "markdown",  // or "json", "pdf_url"
    content: "# Report Title\n\nYour markdown content...",
    metadata: {
      title: "Generated Report",
      createdAt: new Date().toISOString(),
    }
  }
}, "*");
```

### Receiving Context from Glass AI

Your tool receives context via URL parameters:

```
https://your-tool.com/path?brandName=Acme&clientName=John
```

Parse these in your app to pre-populate fields:

```javascript
const params = new URLSearchParams(window.location.search);
const brandName = params.get("brandName");
const clientName = params.get("clientName");
```

---

## Adding a New External Tool

1. **Build the tool** in your external project with a stable URL
2. **Add the manifest** entry in `src/lib/external-task-manifest.ts`
3. **Test the launch** — verify URL params pass correctly
4. **Test output return** (if applicable) — verify postMessage works
5. **Add to task library** — the manifest auto-registers in the search

---

## Best Practices

- **Stable URLs**: Your tool URL must be stable and accessible
- **Responsive**: Tools should work in both iframe (embedded) and standalone (tab) modes
- **Branded**: Maintain visual consistency with the Glass AI design system
- **Fast**: Tools should load within 3 seconds
- **Error handling**: Show clear error states if context params are missing
- **Output format**: Use markdown for text content, JSON for structured data, PDF URLs for documents

---

## Example: Adding a New Tool

```typescript
// In src/lib/external-task-manifest.ts, add to EXTERNAL_TASKS array:
{
  id: "ext-my-new-tool",
  label: "My New Tool",
  icon: "Sparkles",
  description: "Does something amazing",
  category: "Productivity",
  personas: "professional",
  integration: {
    sourceProject: "My Project",
    toolUrl: "https://my-app.com/tool",
    launchMode: "tab",
    contextParams: ["clientName"],
    returnsOutput: true,
    outputFormat: "markdown",
  },
  inputs: {
    required: [
      { key: "clientName", label: "Client name", placeholder: "Who is this for?", type: "text" },
    ],
  },
  outputs: {
    deliverables: ["Generated output"],
    chainable: true,
    suggestedNextTasks: ["email-followup"],
  },
}
```
