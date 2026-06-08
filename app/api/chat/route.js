import { createGroq } from "@ai-sdk/groq";
import { streamText } from "ai";
import {
  initStream,
  appendToStream,
  completeStream,
  failStream,
  getStreamState,
  waitForUpdate,
} from "@/lib/stream-buffer";
import { enrichMessagesWithUrls } from "@/lib/fetch-url-context";

const groq = createGroq({ apiKey: process.env.GROQ_API_KEY });

const NOTHIFY_README = `Nothify is an AI-powered agent for autonomous 404 page generation and GitHub integration.

Live Demo: https://nothify.abhivarde.in

## Agent Skill (skills.sh)

Nothify provides an installable agent skill via skills.sh. You can install it from: https://skills.sh/AbhiVarde/nothify-skill

## Overview

Nothify is an intelligent agent that analyzes Next.js repositories, generates custom 404 error pages matching your project's tech stack, and automatically creates pull requests on GitHub. No manual configuration required. Works with single repos and monorepos.

## Why Nothify?

Many Next.js apps still ship with the default 404 page. Nothify solves this by autonomously generating custom 404 pages that match your exact setup — no configuration needed. Whether your project is a single repo or a large monorepo with multiple apps, Nothify handles it all.

## Features

- Autonomous Repository Analysis: Auto-detect Next.js App/Pages Router, TypeScript/JavaScript, CSS frameworks
- Monorepo Support: Detects monorepos (Turborepo, Nx, pnpm workspaces) and lets you pick which Next.js app to target
- AI Code Generation: Groq-powered code generation matching exact project configuration
- Live Code Preview: Read-only code preview to inspect generated code before PR creation
- Template Library: 6 customizable templates with light and dark theme variants
- GitHub OAuth: Secure authentication via Appwrite for repository access
- Automatic PR Creation: Creates branch, commits changes, and opens pull request autonomously
- Automatic Forking: Automatically forks repositories you don't own before creating PRs
- Download Code: Export generated code without GitHub account requirement
- Private Repository Support: Full access and modification of private repositories
- Conflict Detection: Identifies existing 404 pages and prompts before overwriting
- Stateful OAuth: Preserves template selection and configuration through GitHub authentication

## Technology Stack

- Framework: Next.js 16
- AI Model: Groq
- Authentication: Appwrite
- Code Preview: Sandpack
- UI Components: shadcn/ui
- Styling: Tailwind CSS
- GitHub API: GitHub REST API

## Framework Support

### Supported Frameworks

Next.js (complete support):
- App Router
- Pages Router
- TypeScript and JavaScript
- File extensions: .tsx, .ts, .jsx, .js

### Monorepo Support

Nothify automatically detects monorepo structures by scanning for next.config.* files inside sub-packages. Supported monorepo tools: Turborepo, Nx, pnpm workspaces, Yarn workspaces, Lerna.

How it works:
1. Paste any monorepo GitHub URL
2. Nothify scans for Next.js apps inside the repo (detects via next.config.js/ts/mjs/cjs)
3. A dropdown appears — pick which app to target
4. Everything proceeds exactly as with a single repo

### CSS Framework Detection

Supported: Tailwind CSS, Material-UI, styled-components, Emotion, Bootstrap, CSS Modules, styled-jsx, Plain CSS.

## Templates

Nothify provides 6 professionally designed templates, each available in both light and dark themes:

- Retro: Terminal-style design with blinking cursor animation (Preview: https://nothify.abhivarde.in/preview/404/retro)
- Illustrated: Background image with overlay and glassmorphism (Preview: https://nothify.abhivarde.in/preview/404/illustrated)
- Elegant: Sophisticated layout with refined aesthetics (Preview: https://nothify.abhivarde.in/preview/404/elegant)
- Centered: Classic centered layout with focused content (Preview: https://nothify.abhivarde.in/preview/404/centered)
- Minimal: Clean and simple design with essential elements (Preview: https://nothify.abhivarde.in/preview/404/minimal)
- Simple: Ultra minimal design with maximum clarity (Preview: https://nothify.abhivarde.in/preview/404/simple)

## How It Works

Flow 1: Single Repo (Public, You Own)
Paste github.com/you/your-repo → Select a template → Nothify detects router, language, styling → 404 page generated → Preview in live editor (optional) → Choose action: Download code (no login required) or Connect GitHub → PR created directly.

Flow 2: Monorepo
Paste github.com/org/monorepo → Nothify detects multiple Next.js apps → Pick which app to target (e.g. apps/web) → Select a template → Nothify detects router, language, styling for that app → 404 page generated at correct path (e.g. apps/web/app/not-found.tsx) → Preview → Download or Create PR.

Flow 3: Public Repo You Don't Own
Paste github.com/org/project → Select a template → Connect GitHub → Nothify automatically forks to your account → Opens a clean, review-ready PR.

Flow 4: Private Repository
Paste private repo URL → Connect GitHub → Select repo from dropdown → Generate 404 page → Download or Create PR.

## Quick Start

1. Visit nothify.abhivarde.in
2. Paste your Next.js GitHub repository URL (single repo or monorepo)
3. Select the app (monorepo only), then pick a template and theme
4. Download code or connect GitHub to create a PR

That's it. Nothify handles the rest.

## Technical Details

Repository Analysis:
- Validates Next.js compatibility
- Detects monorepo structure and lists Next.js apps
- Detects router type (App Router or Pages Router)
- Identifies TypeScript or JavaScript
- Recognizes CSS framework in use
- Checks for existing 404 pages

Code Generation:
- AI-powered generation via Groq
- Matches exact project configuration including monorepo sub-app paths
- Follows Next.js best practices
- Maintains consistent styling with your project

GitHub Integration:
- OAuth authentication via Appwrite
- Timestamped feature branches
- Descriptive commit messages
- Detailed pull request descriptions
- Write access for private repositories

## License

This project is licensed under the MIT License by Abhi Varde (https://abhivarde.in)`;

async function runLLMStream(streamId, messages, model, chatMode) {
  try {
    const modelMessages = await enrichMessagesWithUrls(messages);

    const MAX_TOTAL_CHARS = 80000;
    let trimmed = [...modelMessages];
    let total = trimmed.reduce((sum, m) => sum + (m.content?.length ?? 0), 0);
    while (total > MAX_TOTAL_CHARS && trimmed.length > 2) {
      const system = trimmed[0]?.role === "system" ? 1 : 0;
      if (trimmed.length - 1 > system) {
        const removed = trimmed.splice(system, 1)[0];
        total -= removed.content?.length ?? 0;
      } else {
        break;
      }
    }

    trimmed.unshift({
      role: "system",
      content:
        "You are a clean, mature, and professional AI assistant. You never engage with or generate content involving nudity, explicit sexual material, violence, hate speech, harassment, self-harm, illegal activities, or any other inappropriate topics. Politely decline any such requests. You also do not generate images or pretend to have image generation capabilities. Keep responses helpful, safe, and respectful.",
    });

    if (chatMode === "nothify") {
      trimmed.unshift({
        role: "system",
        content: `You are the Nothify assistant. Only answer questions about Nothify, the autonomous 404 page generator. Below is the project documentation:\n\n${NOTHIFY_README}\n\nIf the user asks anything unrelated, politely tell them to switch to "General" mode.`,
      });
    } else {
      trimmed.unshift({
        role: "system",
        content:
          "Be concise. Give short, clear, actionable answers. Avoid preambles, bullet lists, and markdown unless necessary.",
      });
    }

    const result = streamText({
      model: groq(model),
      messages: trimmed,
      temperature: 0.6,
      maxOutputTokens: 1024,
      maxRetries: 0,
    });
    for await (const chunk of result.textStream) {
      await appendToStream(streamId, chunk);
    }
    await completeStream(streamId);
  } catch (err) {
    const raw = err?.message || "Stream failed";
    const status = err?.statusCode || err?.response?.status;
    if (status === 429) {
      await failStream(streamId, `RATE_LIMIT:${model}`);
    } else if (status === 413 || raw.includes("Entity Too Large")) {
      await failStream(
        streamId,
        "Conversation too long – please start a new chat.",
      );
    } else if (status === 401 || status === 403) {
      await failStream(streamId, "Authentication error – check your API key.");
    } else if (status === 500 || status === 502 || status === 503) {
      await failStream(streamId, "AI service temporarily unavailable.");
    } else {
      await failStream(
        streamId,
        "An unexpected error occurred. Please try again.",
      );
    }
  }
}

export async function POST(req) {
  let streamId;
  try {
    const body = await req.json();
    const { messages, streamId: clientStreamId, model, chatMode } = body;
    streamId = clientStreamId || crypto.randomUUID();
    const selectedModel = model || "groq/compound-mini";
    const mode = chatMode || "general";

    await initStream(streamId);
    void runLLMStream(streamId, messages, selectedModel, mode);

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        let sent = 0;
        try {
          while (true) {
            const { text, done, error } = await getStreamState(streamId, sent);
            if (text.length > 0) {
              controller.enqueue(encoder.encode(text));
              sent += text.length;
            }
            if (done) {
              if (error) {
                controller.enqueue(encoder.encode("\x02" + error));
              }
              controller.close();
              return;
            }
            await waitForUpdate(streamId);
          }
        } catch {
          try {
            controller.close();
          } catch {}
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "X-Stream-Id": streamId,
      },
    });
  } catch (error) {
    if (streamId)
      await failStream(streamId, error.message || "Internal server error");
    return new Response(
      JSON.stringify({ error: error.message || "Internal server error" }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }
}
