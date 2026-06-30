import { NextResponse } from "next/server";
import { createGroq } from "@ai-sdk/groq";
import { generateText } from "ai";
import { getTemplateSource } from "@/lib/template-source";

const groq = createGroq({
  apiKey: process.env.GROQ_API_KEY,
});

const MODELS = [
  "groq/compound",
  "groq/compound-mini",
  "meta-llama/llama-4-scout-17b-16e-instruct",
];

const CSS_FRAMEWORK_INSTRUCTIONS = {
  tailwind:
    "Use Tailwind CSS utility classes. Use animate-pulse for skeleton elements.",
  "styled-components":
    "Use styled-components with proper imports. Add a pulse keyframe animation for skeleton elements.",
  emotion:
    "Use @emotion/styled with proper imports. Add a pulse keyframe animation. DO NOT use Material-UI components.",
  mui: `Use Material-UI (@mui/material). Import Box, Skeleton from '@mui/material'. Use MUI's built-in Skeleton component with animation='pulse'. Use the sx prop for layout. NEVER use Tailwind color tokens — always use real hex values.
Dark theme hex values: background #0a0a0a, surface #111111, border #262626, skeleton base #1a1a1a, skeleton highlight #262626.
Light theme hex values: background #fafafa, surface #ffffff, border #e5e5e5, skeleton base #e5e5e5, skeleton highlight #d4d4d4.`,
  bootstrap:
    "Use Bootstrap classes with placeholder-glow and placeholder classes for skeleton animation.",
  "css-modules":
    "Use CSS Modules with a separate .module.css file. Add a @keyframes pulse animation for skeletons.",
  "styled-jsx":
    "Use Next.js styled-jsx with inline <style jsx> tags. Add a @keyframes pulse animation.",
  css: "Use plain inline styles with a @keyframes pulse animation via a <style> tag.",
};

export async function POST(request) {
  try {
    const { template, theme, detection } = await request.json();
    const templateCode = getTemplateSource(template);

    const frameworkInstruction =
      CSS_FRAMEWORK_INSTRUCTIONS[detection.cssFramework] ||
      "Use appropriate styling with a pulse skeleton animation.";

    const languageInstruction =
      detection.language === "ts"
        ? "TypeScript — use proper types. Use React.FC or explicit return type annotations."
        : "JavaScript — no type annotations.";

    const prompt = `You are an expert Next.js developer. Generate a production-ready loading.tsx skeleton screen that matches the project configuration and visual style exactly.

PROJECT CONFIGURATION:
- Router: App Router only — export default function Loading(). No props. No "use client" directive needed.
- Language: ${languageInstruction}
- CSS Framework: ${frameworkInstruction}
- Target file: ${detection.loadingTargetFile}

ACTIVE THEME: "${theme}"
- Hardcode all styles for the "${theme}" theme only.
- Do NOT accept a theme prop. The component takes NO props.
- Do NOT add theme toggling or conditional theme logic.
- COLOR RESTRICTION: Use ONLY black, white, and gray/neutral shades for everything, including skeleton blocks and background. NO colored accents.
${
  theme === "dark"
    ? "- Use dark backgrounds (black/near-black) with lighter gray skeleton shimmer elements."
    : "- Use light backgrounds (white/near-white) with darker gray skeleton shimmer elements."
}

VISUAL REFERENCE (match the overall style, spacing, and layout feel of this template — ${template}):
\`\`\`
${templateCode}
\`\`\`

RULES:
1. This is a LOADING skeleton — not a 404 or error page. Show animated placeholder shapes.
2. Match the general layout feel of the template (centered, full screen, same font style).
3. Show 2-3 skeleton blocks: a title placeholder, a subtitle placeholder, and optionally a button placeholder.
4. All skeleton elements must have a pulse/shimmer animation.
5. Use rounded corners on skeleton blocks consistent with the template style.
6. Adapt ONLY the styling syntax to match the CSS framework.
7. Include all necessary imports at the top.
8. Output clean, production-ready code with no comments or explanations.
9. Return ONLY the component code — nothing else.
10. Keep it minimal and clean — loading screens should be simple.
11. STRICT MONOCHROME: skeleton blocks and background must use only black, white, or neutral gray tones. No colored accents anywhere.

CRITICAL: The theme is "${theme}" — hardcode it, never use a prop or toggle.`;

    let lastError = null;
    for (const model of MODELS) {
      try {
        const { text } = await generateText({
          model: groq(model),
          prompt,
          temperature: 0.2,
          maxTokens: 4000,
        });

        if (text && text.trim().length > 0) {
          const cleanCode = text
            .replace(/```[\w]*\n?/g, "")
            .replace(/```$/g, "")
            .trim();

          return NextResponse.json({
            code: cleanCode,
            targetFile: detection.loadingTargetFile,
            detection: detection,
          });
        }
        lastError = new Error("Empty response from model " + model);
      } catch (err) {
        lastError = err;
      }
    }

    throw lastError || new Error("All models failed to generate a response");
  } catch (error) {
    console.error("Loading page generation error:", error);
    return NextResponse.json(
      { error: "Failed to generate loading page", details: error.message },
      { status: 500 },
    );
  }
}
