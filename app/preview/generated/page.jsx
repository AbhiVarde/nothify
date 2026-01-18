"use client";

import { Sandpack } from "@codesandbox/sandpack-react";
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function PreviewGeneratedPage() {
  const [previewData, setPreviewData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const data = sessionStorage.getItem("nothify_preview_data");
    if (data) {
      setPreviewData(JSON.parse(data));
      sessionStorage.removeItem("nothify_preview_data");
    }
    setIsLoading(false);
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-50 dark:bg-neutral-950">
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          Loading preview...
        </p>
      </div>
    );
  }

  if (!previewData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-50 dark:bg-neutral-950 p-4">
        <div className="text-center space-y-4">
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            No preview data found
          </p>
          <Button
            onClick={() => window.close()}
            variant="outline"
            size="sm"
          >
            <X className="w-4 h-4" />
            Close
          </Button>
        </div>
      </div>
    );
  }

  const { code, targetFile, detection, templateName, theme } = previewData;

  let cleanedCode = code
    .replace(/['"]use client['"];?\s*/g, "")
    .replace(
      /export default function\s+\w+\s*\(/g,
      "export default function NotFound(",
    );

  const previewCode = `import React from 'react';

${cleanedCode}
`;

  const dependencies = {
    react: "latest",
    "react-dom": "latest",
  };

  if (detection?.cssFramework === "tailwind") {
    dependencies.tailwindcss = "latest";
  } else if (detection?.cssFramework === "mui") {
    dependencies["@mui/material"] = "latest";
    dependencies["@emotion/react"] = "latest";
    dependencies["@emotion/styled"] = "latest";
  } else if (detection?.cssFramework === "styled-components") {
    dependencies["styled-components"] = "latest";
  } else if (detection?.cssFramework === "emotion") {
    dependencies["@emotion/react"] = "latest";
    dependencies["@emotion/styled"] = "latest";
  }

  const files = {
    "/App.js": {
      code: previewCode,
      active: true,
    },
    "/index.js": {
      code: `import React from 'react';
import { createRoot } from 'react-dom/client';
import NotFound from './App';

const root = createRoot(document.getElementById('root'));
root.render(<NotFound />);`,
    },
    "/styles.css": {
      code:
        detection?.cssFramework === "tailwind"
          ? `@tailwind base;
@tailwind components;
@tailwind utilities;`
          : `body {
  margin: 0;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen',
    'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue',
    sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

* {
  box-sizing: border-box;
}`,
    },
    "/public/index.html": {
      code: `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>404 Preview</title>
  </head>
  <body>
    <div id="root"></div>
  </body>
</html>`,
    },
  };

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-neutral-50 dark:bg-neutral-950">
      {/* Header */}
      <div className="border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shrink-0">
        <div className="px-4 sm:px-6 py-3 sm:py-4">
          {/* Mobile */}
          <div className="flex md:hidden items-center justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-1">
              <h1 className="text-base font-semibold truncate">
                {templateName || "404 Page"}
              </h1>
              <div className="flex flex-wrap items-center gap-1 text-xs text-neutral-600 dark:text-neutral-400">
                <code className="bg-neutral-100 dark:bg-neutral-800 px-1.5 py-0.5 rounded font-mono truncate max-w-36">
                  {targetFile}
                </code>
                <span>·</span>
                <span>
                  {detection?.language === "ts" ? "TypeScript" : "JavaScript"}
                </span>
              </div>
            </div>
            <Button onClick={() => window.close()} size="icon" variant="ghost">
              <X className="w-5 h-5" />
            </Button>
          </div>

          {/* Desktop */}
          <div className="hidden md:flex items-center justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <h1 className="text-lg font-semibold truncate">
                {templateName || "404 Page"}
              </h1>
              <div className="flex items-center gap-2 text-sm text-neutral-600 dark:text-neutral-400">
                <code className="bg-neutral-100 dark:bg-neutral-800 px-1.5 py-0.5 rounded font-mono">
                  {targetFile}
                </code>
                <span>·</span>
                <span>
                  {detection?.language === "ts" ? "TypeScript" : "JavaScript"}
                </span>
                <span>·</span>
                <span className="capitalize">{detection?.cssFramework}</span>
                <span>·</span>
                <span className="capitalize">{theme}</span>
              </div>
            </div>
            <Button onClick={() => window.close()} variant="outline" size="sm">
              <X className="w-4 h-4" />
              Close
            </Button>
          </div>
        </div>
      </div>

      {/* Sandpack */}
      <div className="flex-1 min-h-0 overflow-hidden">
        <style jsx global>{`
          .sp-wrapper,
          .sp-layout,
          .sp-stack {
            height: 100% !important;
          }

          .sp-code-editor,
          .sp-preview-container,
          .sp-preview-iframe {
            height: 100% !important;
          }

          @media (max-width: 767px) {
            .sp-layout {
              flex-direction: column !important;
            }

            .sp-code-editor {
              height: 40vh !important;
              max-height: 40vh !important;
              overflow: auto !important;
            }

            .sp-preview-container {
              flex: 1 !important;
              min-height: 0 !important;
            }
          }
        `}</style>

        <Sandpack
          template="react"
          theme="auto"
          files={files}
          customSetup={{ dependencies }}
          options={{
            showNavigator: false,
            showTabs: false,
            showLineNumbers: true,
            editorHeight: "100%",
            editorWidthPercentage: 45,
            autorun: true,
            autoReload: true,
            closableTabs: false,
            readOnly: true,
            showReadOnly: false,
          }}
        />
      </div>
    </div>
  );
}
