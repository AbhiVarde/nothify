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
  tailwind: "Use Tailwind CSS utility classes for all styling.",
  "styled-components":
    "Convert to styled-components with proper imports and styled component definitions.",
  emotion:
    "Convert to @emotion/styled with proper imports. DO NOT use Material-UI components.",
  mui: `Use Material-UI (@mui/material). Import Box, Typography, Button, Container from '@mui/material'. Use the sx prop for all styling. NEVER use Tailwind color tokens — always use real hex values.
Dark theme hex values: background #0a0a0a, surface #111111, border #262626, primary text #ffffff, muted text #525252.
Light theme hex values: background #fafafa, surface #ffffff, border #e5e5e5, primary text #0a0a0a, muted text #a3a3a3.`,
  bootstrap:
    "Convert to Bootstrap classes, replacing Tailwind classes with Bootstrap equivalents.",
  "css-modules": "Convert to CSS Modules with a separate .module.css file.",
  "styled-jsx": "Use Next.js styled-jsx with inline <style jsx> tags.",
  css: "Convert all styles to plain inline styles using the style prop.",
};

export async function POST(request) {
  try {
    const { template, theme, detection } = await request.json();
    const templateCode = getTemplateSource(template);

    const frameworkInstruction =
      CSS_FRAMEWORK_INSTRUCTIONS[detection.cssFramework] ||
      "Use appropriate styling for the project.";

    const routerInstruction =
      detection.router === "app"
        ? `App Router — export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) for TypeScript, or function Error({ error, reset }) for JavaScript. Must include "use client" directive at the top. No metadata export needed.`
        : `Pages Router — export default function CustomError({ statusCode }) for TypeScript add prop types. Standard Next.js error page. Add getInitialProps: CustomError.getInitialProps = ({ res, err }) => { const statusCode = res ? res.statusCode : err ? err.statusCode : 404; return { statusCode }; };`;

    const languageInstruction =
      detection.language === "ts"
        ? "TypeScript — use proper types and interfaces."
        : "JavaScript — no type annotations.";

    const prompt = `You are an expert Next.js developer. Generate a production-ready error page component that matches the project configuration exactly.

PROJECT CONFIGURATION:
- Router: ${routerInstruction}
- Language: ${languageInstruction}
- CSS Framework: ${frameworkInstruction}
- Target file: ${detection.errorTargetFile}

ACTIVE THEME: "${theme}"
- Hardcode all styles for the "${theme}" theme only.
- Do NOT accept a theme prop. Hardcode all colors.
- Do NOT add theme toggling or conditional theme logic.
- COLOR RESTRICTION: Use ONLY black, white, and gray/neutral shades. NO red, no colored accents, no colored buttons. Every color value must be black, white, or a neutral gray tone.
${
  theme === "dark"
    ? "- Use dark backgrounds (black/near-black) and light text (white/light gray)."
    : "- Use light backgrounds (white/near-white) and dark text (black/dark gray)."
}

DESIGN REFERENCE (base your error page on this 404 template style — ${template}):
\`\`\`
${templateCode}
\`\`\`

RULES:
1. Match the EXACT layout, spacing, font sizes, and visual style of the reference template.
2. This is an ERROR page not a 404 — show a generic error message like "Something went wrong" instead of "404".
3. For App Router: include a "Try again" button that calls the reset() function.
4. For Pages Router: show the statusCode if available.
5. Adapt ONLY the styling syntax to match the CSS framework. Keep layout identical.
6. Do NOT add, remove, or change spacing, margins, or paddings beyond the template.
7. Include all necessary imports at the top.
8. Output clean, production-ready code with no comments.
9. Return ONLY the component code — nothing else.
10. STRICT MONOCHROME: every color in the output must be black, white, or a neutral gray. Do not use red, blue, green, or any other hue anywhere — including on buttons, borders, status indicators, or accents.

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
            targetFile: detection.errorTargetFile,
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
    console.error("Error page generation error:", error);
    return NextResponse.json(
      { error: "Failed to generate error page", details: error.message },
      { status: 500 },
    );
  }
}
