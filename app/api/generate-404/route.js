import { NextResponse } from "next/server";
import { createGroq } from "@ai-sdk/groq";
import { generateText } from "ai";

const groq = createGroq({
  apiKey: process.env.GROQ_API_KEY,
});

export async function POST(request) {
  try {
    const { template, theme, detection, templateCode } = await request.json();

    const cssFrameworkInstructions = {
      tailwind: "Use Tailwind CSS utility classes exactly as shown in template",
      "styled-components":
        "Convert to styled-components with proper imports and styled component definitions",
      emotion:
        "Convert to @emotion/styled with proper imports and styled component definitions. DO NOT use Material-UI components.",
      mui: "Convert to Material-UI (@mui/material) components. Import components like Box, Typography, Button, Container from '@mui/material'. Use MUI's sx prop for styling. Replace all div/span with appropriate MUI components.",
      bootstrap:
        "Convert to Bootstrap classes, replacing Tailwind classes with Bootstrap equivalents",
      "css-modules":
        "Convert to CSS modules with separate .module.css file imports",
      "styled-jsx": "Use Next.js styled-jsx with <style jsx> tags",
      css: "Convert to inline styles or create separate CSS with proper className references",
    };

    const prompt = `You are an expert Next.js developer. Generate a 404 error page component that matches the user's exact project configuration.

PROJECT CONFIGURATION:
- Framework: Next.js ${
      detection.router === "app" ? "App Router" : "Pages Router"
    }
- Language: ${detection.language === "ts" ? "TypeScript" : "JavaScript"}
- File Extension: ${detection.extension}
- CSS Framework: ${detection.cssFramework}
- Target File: ${detection.targetFile}

TEMPLATE REFERENCE (${template} - ${theme} theme):
\`\`\`
${templateCode}
\`\`\`

REQUIREMENTS:
1. Convert the template code to match the EXACT configuration above
2. ${
      cssFrameworkInstructions[detection.cssFramework] ||
      "Use appropriate styling"
    }
3. Use ${
      detection.language === "ts"
        ? "TypeScript with proper types (use React.FC or explicit return types)"
        : "JavaScript"
    }
4. Maintain the EXACT SAME DESIGN, LAYOUT, and VISUAL APPEARANCE as the template
5. Keep the SAME COLOR SCHEME for the ${theme} theme
6. For App Router: export default function NotFound() - no metadata export needed
7. For Pages Router: export default function Custom404() - proper Next.js page structure
8. Include ALL necessary imports at the top
9. Make it production-ready, clean code with no comments
10. Return ONLY the code, no explanations

CRITICAL: The generated component must look IDENTICAL to the template, just adapted to the user's stack.`;

    const { text } = await generateText({
      model: groq("llama-3.3-70b-versatile"),
      prompt,
      temperature: 0.3,
      maxTokens: 4000,
    });

    let cleanCode = text
      .replace(/```[\w]*\n?/g, "")
      .replace(/```$/g, "")
      .trim();

    return NextResponse.json({
      code: cleanCode,
      targetFile: detection.targetFile,
      detection: detection,
    });
  } catch (error) {
    console.error("Code generation error:", error);
    return NextResponse.json(
      { error: "Failed to generate code", details: error.message },
      { status: 500 }
    );
  }
}
