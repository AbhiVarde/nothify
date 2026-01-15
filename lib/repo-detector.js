export class RepoDetector {
  constructor(tree, packageJson) {
    this.tree = tree || [];
    this.packageJson = packageJson || {};
  }

  isNextJs() {
    const dependencies = {
      ...this.packageJson.dependencies,
      ...this.packageJson.devDependencies,
    };
    return "next" in dependencies;
  }

  detectRouter() {
    const hasAppDir = this.tree.some(
      (file) => file.path.startsWith("app/") || file.path.startsWith("src/app/")
    );

    const hasPagesDir = this.tree.some(
      (file) =>
        file.path.startsWith("pages/") || file.path.startsWith("src/pages/")
    );

    if (hasAppDir) return "app";
    if (hasPagesDir) return "pages";

    return null;
  }

  detectLanguage() {
    const hasTsConfig = this.tree.some((file) => file.path === "tsconfig.json");
    if (hasTsConfig) return "ts";

    const hasTsFiles = this.tree.some(
      (file) =>
        file.path.endsWith(".ts") ||
        file.path.endsWith(".tsx") ||
        file.path.endsWith(".mts")
    );
    if (hasTsFiles) return "ts";

    const dependencies = {
      ...this.packageJson.dependencies,
      ...this.packageJson.devDependencies,
    };
    if ("typescript" in dependencies) return "ts";

    return "js";
  }

  getFileExtension(isComponent = true) {
    const lang = this.detectLanguage();
    if (lang === "ts") {
      return isComponent ? "tsx" : "ts";
    }
    return isComponent ? "jsx" : "js";
  }

  checkExisting404() {
    const router = this.detectRouter();

    if (router === "pages") {
      const found = this.tree.find(
        (file) =>
          file.path === "pages/404.js" ||
          file.path === "pages/404.jsx" ||
          file.path === "pages/404.ts" ||
          file.path === "pages/404.tsx"
      );
      return found ? found.path : null;
    } else if (router === "app") {
      const found = this.tree.find(
        (file) =>
          file.path === "app/not-found.js" ||
          file.path === "app/not-found.jsx" ||
          file.path === "app/not-found.ts" ||
          file.path === "app/not-found.tsx"
      );
      return found ? found.path : null;
    }

    return null;
  }

  detectCSSFramework() {
    const dependencies = {
      ...this.packageJson.dependencies,
      ...this.packageJson.devDependencies,
    };

    if (
      "@mui/material" in dependencies ||
      "@material-ui/core" in dependencies
    ) {
      return "mui";
    }

    if ("tailwindcss" in dependencies) {
      return "tailwind";
    }

    if ("styled-components" in dependencies) {
      return "styled-components";
    }

    if (
      "@emotion/react" in dependencies &&
      !("@mui/material" in dependencies)
    ) {
      return "emotion";
    }

    if ("bootstrap" in dependencies) {
      return "bootstrap";
    }

    const hasModuleCSS = this.tree.some((file) =>
      file.path.endsWith(".module.css")
    );
    if (hasModuleCSS) return "css-modules";

    const hasStyleJsxDep = "styled-jsx" in dependencies;
    if (hasStyleJsxDep) return "styled-jsx";

    return "css";
  }

  detect() {
    if (!this.isNextJs()) {
      return {
        framework: null,
        router: null,
        language: null,
        extension: null,
        cssFramework: null,
        has404: false,
        existing404Path: null,
        error: "Not a Next.js repository",
      };
    }

    const router = this.detectRouter();
    const language = this.detectLanguage();
    const extension = this.getFileExtension(true);
    const cssFramework = this.detectCSSFramework();
    const existing404Path = this.checkExisting404();

    return {
      framework: "nextjs",
      router,
      language,
      extension,
      cssFramework,
      has404: existing404Path !== null,
      existing404Path,
      isNextJs: true,
      targetFile:
        router === "app"
          ? `app/not-found.${extension}`
          : `pages/404.${extension}`,
    };
  }

  getSummary() {
    const detection = this.detect();

    if (!detection.framework) {
      return detection.error;
    }

    const routerName =
      detection.router === "app" ? "App Router" : "Pages Router";
    const langName = detection.language === "ts" ? "TypeScript" : "JavaScript";

    return `Next.js ${routerName} with ${langName}`;
  }
}
