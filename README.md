<img src="app/favicon.ico" alt="Nothify Logo" width="56" height="56" />

<h1>Nothify</h1>

<p>
  AI-powered agent for autonomous 404 page generation and GitHub integration.
</p>

## Overview

Nothify is an intelligent agent that analyzes Next.js repositories, generates custom 404 error pages matching your project's tech stack, and automatically creates pull requests on GitHub. No manual configuration required.

**Live Demo:** [nothify.abhivarde.in](https://nothify.abhivarde.in)

## Why Nothify?

Many Next.js apps still ship with the default 404 page. Nothify solves this by autonomously generating custom 404 pages that match your exact setup-no configuration needed.

## Features

| Feature | Description |
|---------|-------------|
| Autonomous Repository Analysis | Auto-detect Next.js App/Pages Router, TypeScript/JavaScript, CSS frameworks |
| AI Code Generation | Groq-powered code generation matching exact project configuration |
| Live Code Preview | Interactive Sandpack editor to preview and test generated code before PR creation |
| Template Library | 5 customizable templates with light and dark theme variants |
| GitHub OAuth | Secure authentication via Appwrite for repository access |
| Automatic PR Creation | Creates branch, commits changes, and opens pull request autonomously |
| Automatic Forking | Automatically forks repositories you don't own before creating PRs |
| Download Code | Export generated code without GitHub account requirement |
| Private Repository Support | Full access and modification of private repositories |
| Conflict Detection | Identifies existing 404 pages and prompts before overwriting |
| Stateful OAuth | Preserves template selection and configuration through GitHub authentication |

## Technology Stack

| Component | Technology |
|-----------|-----------|
| Framework | [Next.js 16](https://nextjs.org) |
| AI Model | [Groq](https://groq.com) |
| Authentication | [Appwrite](https://appwrite.io) |
| Code Preview | [Sandpack](https://sandpack.codesandbox.io) |
| UI Components | [shadcn/ui](https://ui.shadcn.com) |
| Styling | [Tailwind CSS](https://tailwindcss.com) |
| GitHub API | [GitHub REST API](https://docs.github.com/en/rest) |

## Framework Support

### Supported Frameworks

**Next.js** (Complete support)
- App Router
- Pages Router
- TypeScript and JavaScript
- File extensions: `.tsx`, `.ts`, `.jsx`, `.js`

### CSS Framework Detection

| Framework | Supported |
|-----------|-----------|
| Tailwind CSS | Yes |
| Material-UI | Yes |
| styled-components | Yes |
| Emotion | Yes |
| Bootstrap | Yes |
| CSS Modules | Yes |
| styled-jsx | Yes |
| Plain CSS | Yes |

## Templates

Nothify provides **5 professionally designed templates**, each available in both **light** and **dark** themes:

| Template | Description | Preview |
|----------|-------------|---------|
| Minimal | Clean and simple design with essential elements | [Preview](https://nothify.abhivarde.in/preview/404/minimal) |
| Centered | Classic centered layout with focused content | [Preview](https://nothify.abhivarde.in/preview/404/centered) |
| Illustrated | Large typography with visual emphasis | [Preview](https://nothify.abhivarde.in/preview/404/illustrated) |
| Simple | Ultra minimal design with maximum clarity | [Preview](https://nothify.abhivarde.in/preview/404/simple) |
| Elegant | Sophisticated layout with refined aesthetics | [Preview](https://nothify.abhivarde.in/preview/404/elegant) |

**Theme Options:**
- Light theme (default)
- Dark theme

Users can preview each template before selection and toggle between themes to match their project design.

## Live Code Preview

Nothify includes an **interactive code preview** powered by Sandpack, allowing you to see and test your generated 404 page before creating a pull request or downloading code.

### Preview Features

| Feature | Description |
|---------|-------------|
| Live Editing | Modify code in real-time with instant visual feedback |
| Split View | Side-by-side code editor and live preview |
| Full Tech Stack Support | Works with all detected frameworks (Tailwind, MUI, TypeScript, etc.) |
| Responsive Testing | Test how your 404 page looks on different screen sizes |
| Zero Setup | No local environment needed—everything runs in the browser |
| Safe Testing | Preview changes without affecting your repository |

### How to Use Preview

1. After generating your 404 page, click **"Preview in New Tab"**
2. Interactive editor opens with your generated code
3. Edit and test changes in real-time
4. Close preview and proceed with PR creation or download

**Preview URL:** `https://nothify.abhivarde.in/preview/generated`

The preview runs entirely in your browser using Sandpack's WebContainer technology, providing a real development environment without any backend setup.

## How It Works

### Flow 1: Public Repo You Own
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
         ↓
No forks. No re-selection. State preserved through OAuth.
```

**Key Features:** 
- Template selection and configuration persist when you connect GitHub—no need to start over
- Interactive code preview with live editing before committing

### Flow 2: Public Repo You Don't Own
```
Paste github.com/org/project
         ↓
Select a template
         ↓
Connect GitHub
         ↓
Nothify detects you don't own it
         ↓
404 page generated
         ↓
Preview in live editor (optional)       
         ↓
Automatically forks to your account
         ↓
Opens a clean, review-ready PR
```

**Key Features:** 
- Automatic forking with clear UI feedback—completely hands-off
- Test code in browser before creating PR

### Flow 3: Private Repository
```
Paste private repo URL
         ↓
Nothify detects restricted access
         ↓
Connect GitHub
         ↓
Select repo from dropdown
         ↓
Generate 404 page
         ↓
Preview in live editor (optional)
         ↓
Choose action:
  • Download code
  • Create PR
```

**Key Features:** 
- Works end-to-end with private repositories using OAuth permissions
- Verify output before merging into private codebase

## Quick Start

1. **Visit** [nothify.abhivarde.in](https://nothify.abhivarde.in)
2. **Paste** your Next.js GitHub repository URL
3. **Select** a template and theme
4. **Download** code or connect GitHub to create a PR

That's it. Nothify handles the rest.

## Technical Details

### Repository Analysis
- Validates Next.js compatibility
- Detects router type (App Router or Pages Router)
- Identifies TypeScript or JavaScript
- Recognizes CSS framework in use
- Checks for existing 404 pages

### Code Generation
- AI-powered generation via Groq
- Matches exact project configuration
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
