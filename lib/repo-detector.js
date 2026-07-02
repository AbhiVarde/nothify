export class RepoDetector {
  constructor(tree, packageJson, subAppPath = null) {
    this.tree = tree || [];
    this.packageJson = packageJson || {};
    this.subAppPath = subAppPath;
  }

  isNextJs() {
    const dependencies = {
      ...this.packageJson.dependencies,
      ...this.packageJson.devDependencies,
    };
    return "next" in dependencies;
  }

  detectMonorepoApps() {
    const rootDeps = {
      ...this.packageJson.dependencies,
      ...this.packageJson.devDependencies,
    };

    if ("next" in rootDeps) return null;

    const packageJsonFiles = this.tree.filter(
      (file) =>
        file.path.endsWith("/package.json") && file.path.split("/").length >= 3,
    );

    const apps = packageJsonFiles
      .map((file) => file.path.replace("/package.json", ""))
      .filter((appPath) => {
        const hasNextConfig = this.tree.some(
          (file) =>
            file.path === `${appPath}/next.config.js` ||
            file.path === `${appPath}/next.config.ts` ||
            file.path === `${appPath}/next.config.mjs` ||
            file.path === `${appPath}/next.config.cjs`,
        );
        return hasNextConfig;
      });

    return apps.length > 0 ? apps : null;
  }

  detectRouter() {
    const prefix = this.subAppPath ? `${this.subAppPath}/` : "";

    const hasAppDir = this.tree.some(
      (file) =>
        file.path.startsWith(`${prefix}app/`) ||
        file.path.startsWith(`${prefix}src/app/`),
    );

    const hasPagesDir = this.tree.some(
      (file) =>
        file.path.startsWith(`${prefix}pages/`) ||
        file.path.startsWith(`${prefix}src/pages/`),
    );

    if (hasAppDir) return "app";
    if (hasPagesDir) return "pages";

    return null;
  }

  detectLanguage() {
    const prefix = this.subAppPath ? `${this.subAppPath}/` : "";

    const hasTsConfig = this.tree.some(
      (file) => file.path === `${prefix}tsconfig.json`,
    );
    if (hasTsConfig) return "ts";

    const sourceDirs = [
      `${prefix}app/`,
      `${prefix}src/app/`,
      `${prefix}pages/`,
      `${prefix}src/pages/`,
      `${prefix}components/`,
      `${prefix}src/components/`,
    ];

    const hasTsFiles = this.tree.some((file) => {
      if (!sourceDirs.some((dir) => file.path.startsWith(dir))) return false;
      if (file.path.includes("node_modules/")) return false;
      if (file.path.endsWith(".d.ts")) return false;
      return (
        file.path.endsWith(".ts") ||
        file.path.endsWith(".tsx") ||
        file.path.endsWith(".mts")
      );
    });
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
    const prefix = this.subAppPath ? `${this.subAppPath}/` : "";
    const router = this.detectRouter();

    if (router === "pages") {
      const found = this.tree.find(
        (file) =>
          file.path === `${prefix}pages/404.js` ||
          file.path === `${prefix}pages/404.jsx` ||
          file.path === `${prefix}pages/404.ts` ||
          file.path === `${prefix}pages/404.tsx`,
      );
      return found ? found.path : null;
    } else if (router === "app") {
      const found = this.tree.find(
        (file) =>
          file.path === `${prefix}app/not-found.js` ||
          file.path === `${prefix}app/not-found.jsx` ||
          file.path === `${prefix}app/not-found.ts` ||
          file.path === `${prefix}app/not-found.tsx`,
      );
      return found ? found.path : null;
    }

    return null;
  }

  checkExistingError() {
    const prefix = this.subAppPath ? `${this.subAppPath}/` : "";
    const router = this.detectRouter();

    if (router === "pages") {
      const found = this.tree.find(
        (file) =>
          file.path === `${prefix}pages/_error.js` ||
          file.path === `${prefix}pages/_error.jsx` ||
          file.path === `${prefix}pages/_error.ts` ||
          file.path === `${prefix}pages/_error.tsx`,
      );
      return found ? found.path : null;
    } else if (router === "app") {
      const found = this.tree.find(
        (file) =>
          file.path === `${prefix}app/error.js` ||
          file.path === `${prefix}app/error.jsx` ||
          file.path === `${prefix}app/error.ts` ||
          file.path === `${prefix}app/error.tsx`,
      );
      return found ? found.path : null;
    }

    return null;
  }

  checkExistingLoading() {
    const prefix = this.subAppPath ? `${this.subAppPath}/` : "";
    const router = this.detectRouter();

    if (router !== "app") return null;

    const found = this.tree.find(
      (file) =>
        file.path === `${prefix}app/loading.js` ||
        file.path === `${prefix}app/loading.jsx` ||
        file.path === `${prefix}app/loading.ts` ||
        file.path === `${prefix}app/loading.tsx`,
    );
    return found ? found.path : null;
  }

  detectShadcn() {
    const prefix = this.subAppPath ? `${this.subAppPath}/` : "";

    const hasComponentsJson = this.tree.some(
      (file) => file.path === `${prefix}components.json`,
    );
    if (!hasComponentsJson)
      return { hasShadcn: false, hasSkeletonComponent: false };

    const hasSkeletonComponent = this.tree.some(
      (file) =>
        file.path === `${prefix}components/ui/skeleton.tsx` ||
        file.path === `${prefix}components/ui/skeleton.jsx` ||
        file.path === `${prefix}src/components/ui/skeleton.tsx` ||
        file.path === `${prefix}src/components/ui/skeleton.jsx`,
    );

    return { hasShadcn: true, hasSkeletonComponent };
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

    const prefix = this.subAppPath ? `${this.subAppPath}/` : "";
    const cssSourceDirs = [
      `${prefix}app/`,
      `${prefix}src/app/`,
      `${prefix}pages/`,
      `${prefix}src/pages/`,
      `${prefix}components/`,
      `${prefix}src/components/`,
    ];
    const hasModuleCSS = this.tree.some(
      (file) =>
        cssSourceDirs.some((dir) => file.path.startsWith(dir)) &&
        file.path.endsWith(".module.css"),
    );

    if (hasModuleCSS) return "css-modules";

    const hasStyleJsxDep = "styled-jsx" in dependencies;
    if (hasStyleJsxDep) return "styled-jsx";

    return "css";
  }

  detect() {
    const { hasShadcn, hasSkeletonComponent } = this.detectShadcn();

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
    const prefix = this.subAppPath ? `${this.subAppPath}/` : "";

    const existingErrorPath = this.checkExistingError();
    const existingLoadingPath = this.checkExistingLoading();

    return {
      framework: "nextjs",
      router,
      language,
      extension,
      cssFramework,
      has404: existing404Path !== null,
      existing404Path,
      hasError: existingErrorPath !== null,
      existingErrorPath,
      isNextJs: true,
      subAppPath: this.subAppPath,
      targetFile:
        router === "app"
          ? `${prefix}app/not-found.${extension}`
          : `${prefix}pages/404.${extension}`,
      errorTargetFile:
        router === "app"
          ? `${prefix}app/error.${extension}`
          : `${prefix}pages/_error.${extension}`,
      hasLoading: existingLoadingPath !== null,
      existingLoadingPath,
      loadingTargetFile:
        router === "app" ? `${prefix}app/loading.${extension}` : null,
      hasShadcn,
      hasSkeletonComponent,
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
