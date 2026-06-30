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
    "Use Tailwind CSS utility classes exactly as shown in the template.",
  "styled-components":
    "Convert to styled-components with proper imports and styled component definitions.",
  emotion:
    "Convert to @emotion/styled with proper imports. DO NOT use Material-UI components.",
  mui: `Convert to Material-UI (@mui/material). Import Box, Typography, Button, Container from '@mui/material'. Use the sx prop for all styling. NEVER use Tailwind color tokens like 'neutral.950' or 'green.400' — MUI ignores them. Always use real hex color values.
Dark theme hex values: background #0a0a0a, terminal body #030712, titlebar/footer #111111, border #262626, green text #4ade80, muted text #525252, blue text #60a5fa, red text #f87171.
Light theme hex values: background #f5f5f5, terminal body #ffffff, titlebar/footer #e5e5e5, border #d4d4d4, green text #15803d, muted text #a3a3a3, blue text #3b82f6, red text #ef4444.
Set fontFamily: 'monospace' on the root container for terminal-style templates.`,
  bootstrap:
    "Convert to Bootstrap classes, replacing Tailwind classes with Bootstrap equivalents.",
  "css-modules":
    "Convert to CSS Modules. Create a separate .module.css file and import it.",
  "styled-jsx":
    "Use Next.js styled-jsx with inline <style jsx> tags for all styles.",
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
        ? "App Router — export default function NotFound(). No metadata export needed."
        : "Pages Router — export default function Custom404(). Standard Next.js page structure.";

    const languageInstruction =
      detection.language === "ts"
        ? "TypeScript — use proper types. Use React.FC or explicit return type annotations."
        : "JavaScript — no type annotations.";

    const prompt = `You are an expert Next.js developer. Convert the template below into a production-ready 404 page that matches the project configuration exactly.

PROJECT CONFIGURATION:
- Router: ${routerInstruction}
- Language: ${languageInstruction}
- CSS Framework: ${frameworkInstruction}
- Target file: ${detection.targetFile}

ACTIVE THEME: "${theme}"
- Hardcode all styles for the "${theme}" theme only.
- Do NOT accept a theme prop. The component takes NO props.
- Do NOT add theme toggling or conditional theme logic.
${
  theme === "dark"
    ? "- Use dark backgrounds and light text as shown in the template's dark variant."
    : "- Use light backgrounds and dark text as shown in the template's light variant."
}

TEMPLATE TO CONVERT (${template}):
\`\`\`
${templateCode}
\`\`\`

RULES:
1. Match the EXACT layout, design, spacing, padding, font sizes, and visual appearance of the template — pixel perfect.
2. Adapt ONLY the styling syntax to match the CSS framework. Nothing else changes.
3. Keep ALL text content, structure, spacing, gaps, and interactive elements exactly as in the template.
4. Do NOT add, remove, or change any spacing, margins, paddings, sizes, or colors beyond what the template shows.
5. Do NOT simplify, restructure, or "improve" the layout — copy it exactly.
6. Include all necessary imports at the top.
7. Output clean, production-ready code with no comments or explanations.
8. Return ONLY the component code — nothing else.`;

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
            targetFile: detection.targetFile,
            detection: detection,
          });
        }
        // If text is empty, treat as failure and try next model
        lastError = new Error("Empty response from model " + model);
      } catch (err) {
        lastError = err;
        // Continue to next model
      }
    }

    // All models failed
    throw lastError || new Error("All models failed to generate a response");
  } catch (error) {
    console.error("Code generation error:", error);
    return NextResponse.json(
      { error: "Failed to generate code", details: error.message },
      { status: 500 },
    );
  }
}
