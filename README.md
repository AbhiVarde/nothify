<img src="app/favicon.ico" alt="Nothify Logo" width="56" height="56" />

<h1>Nothify</h1>

<p>
  AI-powered agent for autonomous 404 page generation and GitHub integration.
</p>

## Overview

Nothify is an intelligent agent that analyzes Next.js repositories, generates custom 404 error pages matching your project's tech stack, and automatically creates pull requests on GitHub. No manual configuration required.

**Live Demo:** [nothify.abhivarde.in](https://nothify.abhivarde.in)

## Features

| Feature | Description |
|---------|-------------|
| Autonomous Repository Analysis | Auto-detect Next.js App/Pages Router, TypeScript/JavaScript, CSS frameworks |
| AI Code Generation | Groq-powered code generation matching exact project configuration |
| Template Library | 5 customizable templates with light and dark theme variants |
| GitHub OAuth | Secure authentication via Appwrite for repository access |
| Automatic PR Creation | Creates branch, commits changes, and opens pull request autonomously |
| Automatic Forking | Automatically forks repositories you don’t own before creating PRs |
| Download Code | Export generated code without GitHub account requirement |
| Private Repository Support | Full access and modification of private repositories |
| Conflict Detection | Identifies existing 404 pages and prompts before overwriting |

## Technology Stack

| Component | Technology |
|-----------|-----------|
| Framework | [Next.js 16](https://nextjs.org) |
| AI Model | [Groq](https://groq.com) |
| Authentication | [Appwrite](https://appwrite.io) |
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

## Agent Workflow

### Public Repository Flow
```
1. User pastes GitHub repository URL
   ↓
2. System validates URL format
   ↓
3. Fetches repository structure via GitHub API
   ↓
4. Detects Next.js framework (validates compatibility)
   ↓
5. Analyzes project configuration:
   - Router type (App/Pages)
   - Language (TypeScript/JavaScript)
   - CSS framework
   ↓
6. User selects template (5 options) and theme (light/dark)
   ↓
7. AI generates custom 404 page code matching project stack
   ↓
8. Checks for existing 404 file
   ↓
9. User chooses action:
   Option A: Download Code
   - Downloads generated file directly
   - Manual integration (no GitHub account required)
   
   Option B: Create Pull Request
   - Requires GitHub OAuth connection
   - Proceeds to automated PR workflow
   ↓
10. If PR selected:
    - Authenticates via GitHub OAuth
    - Creates timestamped feature branch
    - Commits generated file with descriptive message
    - Opens pull request with detailed description
    ↓
11. Deployment ready
```

### Private Repository Flow
```
1. User connects GitHub account via OAuth
   ↓
2. Selects private repository from dropdown
   ↓
3. System fetches repository with authenticated access
   ↓
4. Detects Next.js framework (validates compatibility)
   ↓
5. Analyzes project configuration
   ↓
6. User selects template (5 options) and theme (light/dark)
   ↓
7. AI generates custom 404 page code
   ↓
8. Checks for existing 404 file
   ↓
9. User chooses action:
   Option A: Download Code
   - Downloads generated file directly
   - Manual integration
   
   Option B: Create Pull Request
   - Already authenticated
   - Proceeds directly to PR creation
   ↓
10. If PR selected:
    - Creates timestamped feature branch
    - Commits generated file
    - Opens pull request with write permissions
    ↓
11. Deployment ready
```

### Download-Only Workflow

For users who prefer not to connect GitHub or want manual control:
```
1. Complete repository analysis (steps 1-5 from public flow)
   ↓
2. Select template and theme
   ↓
3. AI generates code
   ↓
4. Click "Download Code" button
   ↓
5. Receive generated file (not-found.tsx or 404.jsx)
   ↓
6. Manually add file to your project
   ↓
7. Commit and deploy using your preferred workflow
```

This project is licensed under the [MIT License](https://opensource.org/licenses/MIT) by [Abhi Varde](https://abhivarde.in)
