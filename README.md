<img src="app/favicon.ico" alt="Nothify Logo" width="56" height="56" />

<h1>Nothify</h1>

<p>
  AI-powered agent for autonomous 404 page generation and GitHub integration.
</p>

[![skills.sh](https://skills.sh/b/AbhiVarde/nothify-skill)](https://skills.sh/AbhiVarde/nothify-skill)

## Overview

Nothify is an intelligent agent that analyzes Next.js repositories, generates custom 404 error pages matching your project's tech stack, and automatically creates pull requests on GitHub. No manual configuration required. Works with single repos and monorepos.

**Live Demo:** [nothify.abhivarde.in](https://nothify.abhivarde.in)

## Why Nothify?

Many Next.js apps still ship with the default 404 page. Nothify solves this by autonomously generating custom 404 pages that match your exact setup — no configuration needed. Whether your project is a single repo or a large monorepo with multiple apps, Nothify handles it all.

## Features

| Feature                        | Description                                                                                      |
| ------------------------------ | ------------------------------------------------------------------------------------------------ |
| Autonomous Repository Analysis | Auto-detect Next.js App/Pages Router, TypeScript/JavaScript, CSS frameworks                      |
| Monorepo Support               | Detects monorepos (Turborepo, Nx, pnpm workspaces) and lets you pick which Next.js app to target |
| AI Code Generation             | Groq-powered code generation matching exact project configuration                                |
| Live Code Preview              | Read-only code preview to inspect generated code before PR creation                              |
| Template Library               | 6 customizable templates with light and dark theme variants                                      |
| GitHub OAuth                   | Secure authentication via Appwrite for repository access                                         |
| Automatic PR Creation          | Creates branch, commits changes, and opens pull request autonomously                             |
| Automatic Forking              | Automatically forks repositories you don't own before creating PRs                               |
| Download Code                  | Export generated code without GitHub account requirement                                         |
| Private Repository Support     | Full access and modification of private repositories                                             |
| Conflict Detection             | Identifies existing 404 pages and prompts before overwriting                                     |
| Stateful OAuth                 | Preserves template selection and configuration through GitHub authentication                     |

## Technology Stack

| Component      | Technology                                         |
| -------------- | -------------------------------------------------- |
| Framework      | [Next.js 16](https://nextjs.org)                   |
| AI Model       | [Groq](https://groq.com)                           |
| Authentication | [Appwrite](https://appwrite.io)                    |
| Code Preview   | [Sandpack](https://sandpack.codesandbox.io)        |
| UI Components  | [shadcn/ui](https://ui.shadcn.com)                 |
| Styling        | [Tailwind CSS](https://tailwindcss.com)            |
| GitHub API     | [GitHub REST API](https://docs.github.com/en/rest) |

## Framework Support

### Supported Frameworks

**Next.js** (Complete support)

- App Router
- Pages Router
- TypeScript and JavaScript
- File extensions: `.tsx`, `.ts`, `.jsx`, `.js`

### Monorepo Support

Nothify automatically detects monorepo structures by scanning for `next.config.*` files inside sub-packages. Supported monorepo tools:

| Tool            | Supported |
| --------------- | --------- |
| Turborepo       | Yes       |
| Nx              | Yes       |
| pnpm workspaces | Yes       |
| Yarn workspaces | Yes       |
| Lerna           | Yes       |

**How it works:**

1. Paste any monorepo GitHub URL
2. Nothify scans for Next.js apps inside the repo (detects via `next.config.js/ts/mjs/cjs`)
3. A dropdown appears — pick which app to target
4. Everything proceeds exactly as with a single repo

### CSS Framework Detection

| Framework         | Supported |
| ----------------- | --------- |
| Tailwind CSS      | Yes       |
| Material-UI       | Yes       |
| styled-components | Yes       |
| Emotion           | Yes       |
| Bootstrap         | Yes       |
| CSS Modules       | Yes       |
| styled-jsx        | Yes       |
| Plain CSS         | Yes       |

## Templates

Nothify provides **6 professionally designed templates**, each available in both **light** and **dark** themes:

| Template    | Description                                          | Preview                                                         |
| ----------- | ---------------------------------------------------- | --------------------------------------------------------------- |
| Retro       | Terminal-style design with blinking cursor animation | [Preview](https://nothify.abhivarde.in/preview/404/retro)       |
| Illustrated | Background image with overlay and glassmorphism      | [Preview](https://nothify.abhivarde.in/preview/404/illustrated) |
| Elegant     | Sophisticated layout with refined aesthetics         | [Preview](https://nothify.abhivarde.in/preview/404/elegant)     |
| Centered    | Classic centered layout with focused content         | [Preview](https://nothify.abhivarde.in/preview/404/centered)    |
| Minimal     | Clean and simple design with essential elements      | [Preview](https://nothify.abhivarde.in/preview/404/minimal)     |
| Simple      | Ultra minimal design with maximum clarity            | [Preview](https://nothify.abhivarde.in/preview/404/simple)      |

## How It Works

### Flow 1: Single Repo (Public, You Own)

```
Paste github.com/you/your-repo
         ↓
Select a template
         ↓
Nothify detects router, language, and styling
         ↓
404 page generated
         ↓
Preview in live editor (optional)
         ↓
Choose action:
  • Download code (no login required)
  • Connect GitHub → PR created directly
```

### Flow 2: Monorepo

```
Paste github.com/org/monorepo
         ↓
Nothify detects multiple Next.js apps
         ↓
Pick which app to target (e.g. apps/web)
         ↓
Select a template
         ↓
Nothify detects router, language, and styling for that app
         ↓
404 page generated at correct path (e.g. apps/web/app/not-found.tsx)
         ↓
Preview → Download or Create PR
```

### Flow 3: Public Repo You Don't Own

```
Paste github.com/org/project
         ↓
Select a template → Connect GitHub
         ↓
Nothify automatically forks to your account
         ↓
Opens a clean, review-ready PR
```

### Flow 4: Private Repository

```
Paste private repo URL → Connect GitHub
         ↓
Select repo from dropdown
         ↓
Generate 404 page → Download or Create PR
```

## Quick Start

1. **Visit** [nothify.abhivarde.in](https://nothify.abhivarde.in)
2. **Paste** your Next.js GitHub repository URL (single repo or monorepo)
3. **Select** the app (monorepo only), then pick a template and theme
4. **Download** code or connect GitHub to create a PR

That's it. Nothify handles the rest.

## Technical Details

### Repository Analysis

- Validates Next.js compatibility
- Detects monorepo structure and lists Next.js apps
- Detects router type (App Router or Pages Router)
- Identifies TypeScript or JavaScript
- Recognizes CSS framework in use
- Checks for existing 404 pages

### Code Generation

- AI-powered generation via Groq
- Matches exact project configuration including monorepo sub-app paths
- Follows Next.js best practices
- Maintains consistent styling with your project

### GitHub Integration

- OAuth authentication via Appwrite
- Timestamped feature branches
- Descriptive commit messages
- Detailed pull request descriptions
- Write access for private repositories

## License

This project is licensed under the [MIT License](https://opensource.org/licenses/MIT) by [Abhi Varde](https://abhivarde.in)
