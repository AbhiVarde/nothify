"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { authService } from "@/lib/auth";
import { RepoDetector } from "@/lib/repo-detector";
import { templates } from "@/templates/404";
import {
  Check,
  ChevronRight,
  Coffee,
  Copy,
  CornerDownLeft,
  Github,
  Globe,
  Heart,
  LogOut,
  User,
  WandSparkles,
} from "lucide-react";
import { toast } from "sonner";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import AILinearLoader from "@/components/ai-linear-loader";
import TemplateSelector from "@/components/template-selector";
import { ThemeToggle } from "@/components/theme-toggle";
import { OverwriteDialog } from "@/components/dialogs/OverwriteDialog";
import {
  PRErrorDialog,
  PRSuccessDialog,
} from "@/components/dialogs/PRResultDialogs";
import { NotNextJsDialog } from "@/components/dialogs/NotNextJsDialog";
import { PrivateAuthDialog } from "@/components/dialogs/PrivateAuthDialog";
import { PRConfirmDialog } from "@/components/dialogs/PRConfirmDialog";

const FEATURE_CHIPS = [
  "Auto-Detects Stack",
  "App & Pages Router",
  "Tailwind, MUI, shadcn/ui",
  "404, Error & Loading Pages",
  "Monorepo Support",
  "Auto PR Creation",
];

const githubRepoRegex = /^https?:\/\/github\.com\/([\w-]+)\/([\w.-]+)$/;

export default function Home() {
  const router = useRouter();
  const inputRef = useRef(null);
  const selectedMonorepoAppRef = useRef(null);

  // auth + repo browsing
  const [url, setUrl] = useState("");
  const [isValid, setIsValid] = useState(false);
  const [repoStatus, setRepoStatus] = useState(null);
  const [user, setUser] = useState(null);
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const [repos, setRepos] = useState([]);
  const [githubLogin, setGithubLogin] = useState(null);
  const [selectedRepo, setSelectedRepo] = useState("");
  const [isRepoLoading, setIsRepoLoading] = useState(false);

  // template + theme
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [selectedTheme, setSelectedTheme] = useState("dark");
  const [showTemplateSelector, setShowTemplateSelector] = useState(false);

  // generation state
  const [repoData, setRepoData] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [generatedCode, setGeneratedCode] = useState(null);
  const [generatedError, setGeneratedError] = useState(null);
  const [generatedLoading, setGeneratedLoading] = useState(null);
  const [generateBoth, setGenerateBoth] = useState(false);
  const [generateLoading, setGenerateLoading] = useState(false);
  const [prResult, setPrResult] = useState(null);

  // monorepo
  const [monorepoApps, setMonorepoApps] = useState(null);
  const [selectedMonorepoApp, setSelectedMonorepoApp] = useState(null);

  // flow control
  const [activeDialog, setActiveDialog] = useState(null);
  const [detectionResult, setDetectionResult] = useState(null);
  const [loaderType, setLoaderType] = useState(null);
  const [latestNextVersion, setLatestNextVersion] = useState(null);

  useEffect(() => {
    checkUser();
    fetch("/api/nextjs-version")
      .then((r) => r.json())
      .then((d) => setLatestNextVersion(d.version))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (user) fetchRepos();
  }, [user]);

  useEffect(() => {
    if (repos.length === 0) return;
    const autoSelectRepo = sessionStorage.getItem("nothify_auto_select_repo");
    if (autoSelectRepo) {
      sessionStorage.removeItem("nothify_auto_select_repo");
      const match = repos.find((r) => r.full_name === autoSelectRepo);
      if (match) setSelectedRepo(match.full_name);
      else sessionStorage.setItem("nothify_needs_fork", autoSelectRepo);
    }
    const pendingDialog = sessionStorage.getItem("nothify_pending_dialog");
    if (pendingDialog) {
      sessionStorage.removeItem("nothify_pending_dialog");
      setActiveDialog("pr_confirm");
    }
  }, [repos]);

  const checkUser = async () => {
    try {
      const currentUser = await authService.getCurrentUser();
      if (!currentUser) return;

      setUser(currentUser);
      await authService.handleOAuthCallback();

      if (sessionStorage.getItem("nothify_pending_dialog")) {
        toast.success("Connected to GitHub successfully");
      }

      const pendingPR = sessionStorage.getItem("nothify_pending_pr");
      if (!pendingPR) return;

      const state = JSON.parse(pendingPR);
      sessionStorage.removeItem("nothify_pending_pr");

      setUrl(state.url);
      setRepoData(state.repoData);
      setDetectionResult(state.detectionResult);
      setGeneratedCode(state.generatedCode);
      setSelectedTemplate(state.selectedTemplate);
      setSelectedTheme(state.selectedTheme);
      setIsValid(true);
      setRepoStatus(state.repoStatus);

      const fullUrl = state.url.startsWith("https://")
        ? state.url
        : `https://${state.url}`;
      const match = fullUrl.match(/github\.com\/([^/]+)\/([^/]+)/);
      if (match) {
        const repoFullName = `${match[1]}/${match[2]}`;
        sessionStorage.setItem("nothify_auto_select_repo", repoFullName);
        sessionStorage.setItem("nothify_pending_dialog", "pr_confirm");
      }
      setActiveDialog("pr_confirm");
    } catch (error) {
      console.error("Error checking user:", error);
    }
  };

  const fetchRepos = async () => {
    try {
      setIsRepoLoading(true);
      const token = await authService.getGitHubToken();
      if (!token) return toast.error("Failed to get GitHub token");

      const [reposRes, userRes] = await Promise.all([
        fetch("/api/github/repos", {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch("https://api.github.com/user", {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      if (!reposRes.ok) throw new Error("Failed to fetch repositories");
      setRepos(await reposRes.json());

      if (userRes.ok) {
        const ghUser = await userRes.json();
        setGithubLogin(ghUser.login);
      }
    } catch (error) {
      console.error("Repo fetch error:", error);
      toast.error("Failed to load repositories");
    } finally {
      setIsRepoLoading(false);
    }
  };

  const resetGeneration = () => {
    setSelectedTemplate(null);
    setSelectedTheme("dark");
    setActiveDialog(null);
    setGeneratedCode(null);
    setGeneratedError(null);
    setGeneratedLoading(null);
    setPrResult(null);
    setDetectionResult(null);
    setMonorepoApps(null);
    setSelectedMonorepoApp(null);
  };

  // shared: given tree/packageJson, run full detection + branch the UI state
  const runDetection = (tree, packageJson, subAppPath = null) => {
    const detector = new RepoDetector(tree, packageJson, subAppPath);

    const monoapps = detector.detectMonorepoApps();
    if (monoapps) {
      setMonorepoApps(monoapps);
      setSelectedMonorepoApp(null);
      setShowTemplateSelector(false);
      setActiveDialog(null);
      return { status: "monorepo" };
    }

    if (!detector.isNextJs()) {
      setRepoStatus("not_nextjs");
      setShowTemplateSelector(false);
      setActiveDialog("not_nextjs");
      return { status: "not_nextjs" };
    }

    const result = detector.detect();
    setDetectionResult(result);
    return { status: "ok", result };
  };

  const validateAndCheckRepo = async (repoUrl) => {
    const fullUrl = `https://${repoUrl}`;
    const valid = githubRepoRegex.test(fullUrl);
    setIsValid(valid);

    if (!valid) {
      setRepoStatus(null);
      setRepoData(null);
      setShowTemplateSelector(false);
      setActiveDialog(null);
      return;
    }

    const [, owner, repo] = fullUrl.match(githubRepoRegex);

    try {
      const token = user ? await authService.getGitHubToken() : null;
      const headers = token ? { Authorization: `Bearer ${token}` } : {};

      const response = await fetch(
        `/api/github/tree?owner=${encodeURIComponent(owner)}&repo=${encodeURIComponent(repo)}`,
        { headers },
      );

      if (!response.ok) {
        setRepoStatus(response.status === 404 ? "not_found" : "error");
        setRepoData(null);
        setShowTemplateSelector(false);
        setActiveDialog(null);
        toast.error(
          response.status === 404
            ? "Repository not found"
            : "Failed to validate repository",
        );
        return;
      }

      const data = await response.json();
      setRepoStatus(data.status);
      setRepoData(data);

      const { status } = runDetection(data.tree, data.packageJson);
      if (status !== "ok") return;

      if (data.status === "private" && !user) {
        setActiveDialog("private_auth");
        setShowTemplateSelector(false);
      } else {
        setActiveDialog(null);
        setShowTemplateSelector(
          data.status === "public" || (data.status === "private" && user),
        );
      }
    } catch (error) {
      console.error("Error validating repo:", error);
      setRepoStatus("error");
      setRepoData(null);
      setShowTemplateSelector(false);
      setActiveDialog(null);
    }
  };

  const handleInputChange = async (e) => {
    let val = e.target.value;
    if (val.startsWith("https://")) val = val.substring(8);
    else if (val.startsWith("http://")) val = val.substring(7);

    setUrl(val);
    resetGeneration();
    await validateAndCheckRepo(val);
  };

  const handleRepoSelect = async (repoFullName) => {
    setSelectedRepo(repoFullName);
    setIsValid(true);
    resetGeneration();

    try {
      const [owner, repo] = repoFullName.split("/");
      const token = await authService.getGitHubToken();

      const response = await fetch(
        `/api/github/tree?owner=${encodeURIComponent(owner)}&repo=${encodeURIComponent(repo)}`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      if (!response.ok) throw new Error("Failed to fetch repository");

      const data = await response.json();
      setRepoStatus(data.status);
      setRepoData(data);

      const { status } = runDetection(data.tree, data.packageJson);
      if (status === "ok") setShowTemplateSelector(true);
    } catch (error) {
      console.error("Error fetching repo:", error);
      setRepoStatus("error");
      setRepoData(null);
      setShowTemplateSelector(false);
    }
  };

  const generateDetectionSteps = (detector, isOverwriteFlow = false) => {
    if (isOverwriteFlow) {
      return [
        "Proceeding with overwrite...",
        "Preparing component structure...",
        "Generating 404 page code...",
        "✓ 404 page ready for deployment",
      ];
    }

    const steps = ["Analyzing repository structure..."];
    if (!detector.isNextJs()) {
      return [
        ...steps,
        "✗ Next.js not found",
        "⚠ This repository is not a Next.js project",
      ];
    }

    steps.push("✓ Next.js framework detected", "Identifying router type...");
    const router = detector.detectRouter();
    if (!router) {
      return [
        ...steps,
        "✗ No router found",
        "⚠ Unable to detect Next.js router configuration",
      ];
    }

    steps.push(
      router === "app" ? "✓ App Router detected" : "✓ Pages Router detected",
    );
    steps.push("Checking language configuration...");
    steps.push(
      detector.detectLanguage() === "ts"
        ? "✓ TypeScript detected"
        : "✓ JavaScript detected",
    );
    steps.push("Scanning CSS framework...");
    steps.push(`✓ ${detector.detectCSSFramework()} detected`);
    steps.push("Detecting existing 404 page...");

    const existing = detector.checkExisting404();
    if (existing) {
      steps.push(`✓ Found ${existing}`);
      return [...steps, "⚠ Existing 404 page found - awaiting confirmation"];
    }

    steps.push("✓ No existing 404 page");
    return [
      ...steps,
      "Preparing component structure...",
      "Generating 404 page code...",
      "✓ 404 page ready for deployment",
    ];
  };

  const callGenerateApi = (endpoint, detection) =>
    fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        template: selectedTemplate,
        theme: selectedTheme,
        detection,
      }),
    });

  const generateCode = async (detection) => {
    if (!selectedTemplate) return console.error("No template selected");
    if (detection.error) {
      setIsProcessing(false);
      inputRef.current?.removeAttribute("readonly");
      return;
    }

    try {
      const template = templates.find((t) => t.id === selectedTemplate);
      if (!template) throw new Error("Template not found");

      // 404 is required — run first, must succeed
      const notFoundResponse = await callGenerateApi(
        "/api/generate-404",
        detection,
        template,
      );
      if (!notFoundResponse.ok) throw new Error("Failed to generate 404 code");
      setGeneratedCode(await notFoundResponse.json());

      // error.tsx — optional, sequential, non-blocking on failure
      if (generateBoth && detection.errorTargetFile) {
        try {
          const errorResponse = await callGenerateApi(
            "/api/generate-error",
            detection,
            template,
          );
          if (errorResponse.ok) {
            setGeneratedError(await errorResponse.json());
          } else {
            const errBody = await errorResponse.json().catch(() => null);
            toast.warning(
              `Skipped error.tsx — ${errBody?.details?.split(".")[0] || "generation failed"}`,
            );
          }
        } catch (err) {
          toast.warning("Skipped error.tsx — " + err.message);
        }
      }

      // loading.tsx — optional, sequential, non-blocking on failure
      if (generateLoading && detection.loadingTargetFile) {
        try {
          const loadingResponse = await callGenerateApi(
            "/api/generate-loading",
            detection,
            template,
          );
          if (loadingResponse.ok) {
            setGeneratedLoading(await loadingResponse.json());
          } else {
            const errBody = await loadingResponse.json().catch(() => null);
            toast.warning(
              `Skipped loading.tsx — ${errBody?.details?.split(".")[0] || "generation failed"}`,
            );
          }
        } catch (err) {
          toast.warning("Skipped loading.tsx — " + err.message);
        }
      }

      setIsProcessing(false);
      setLoaderType(null);
      inputRef.current?.removeAttribute("readonly");
      setActiveDialog("pr_confirm");
    } catch (error) {
      console.error("Error generating code:", error);
      toast.error("Failed to generate 404 page: " + error.message);
      setIsProcessing(false);
      setLoaderType(null);
      inputRef.current?.removeAttribute("readonly");
    }
  };

  const handleTemplateSelect = (templateId, theme = "dark") => {
    setSelectedTemplate(templateId);
    setSelectedTheme(theme);
    setShowTemplateSelector(false);
    setIsProcessing(true);
    setLoaderType("initial_detection");
    inputRef.current?.setAttribute("readonly", "readonly");
  };

  const handleInitialDetectionComplete = () => {
    if (!repoData) return;

    const activeApp = selectedMonorepoAppRef.current || selectedMonorepoApp;
    const subPkg = activeApp
      ? (repoData.subPackageJsons?.[activeApp] ?? repoData.packageJson)
      : repoData.packageJson;

    const detector = new RepoDetector(repoData.tree, subPkg, activeApp);
    const result = detector.detect();
    setDetectionResult(result);

    if (result.error || !result.router) {
      setIsProcessing(false);
      setLoaderType(null);
      setActiveDialog("not_nextjs");
      inputRef.current?.removeAttribute("readonly");
      return;
    }

    if (result.has404) {
      setLoaderType(null);
      setActiveDialog("overwrite_confirm");
      setIsProcessing(false);
      inputRef.current?.removeAttribute("readonly");
    } else {
      setLoaderType("generating");
      generateCode(result);
    }
  };

  const handleOverwriteConfirm = () => {
    setActiveDialog(null);
    setIsProcessing(true);
    setLoaderType("overwrite_generation");
    inputRef.current?.setAttribute("readonly", "readonly");
  };

  const handleOverwriteComplete = () => {
    setLoaderType(null);
    if (!detectionResult) {
      setIsProcessing(false);
      inputRef.current?.removeAttribute("readonly");
      return;
    }
    setTimeout(() => generateCode(detectionResult), 100);
  };

  const handleDownloadCode = () => {
    if (!generatedCode) return;
    const blob = new Blob([generatedCode.code], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = generatedCode.targetFile.split("/").pop();
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("Code downloaded successfully");
  };

  const handlePreview = async () => {
    if (!generatedCode) return;

    const previewWindow = window.open("", "_blank");

    try {
      const activeApp = selectedMonorepoAppRef.current || selectedMonorepoApp;
      const repoFullName = selectedRepo || url.replace("github.com/", "");
      const [owner, repo] = repoFullName.split("/");
      const token = user ? await authService.getGitHubToken() : null;

      const payload = {
        owner,
        repo,
        tree: repoData?.tree || [],
        subAppPath: activeApp || null,
        targetFile: generatedCode.targetFile,
        code: generatedCode.code,
        errorTargetFile: generatedError?.targetFile || null,
        errorCode: generatedError?.code || null,
        loadingTargetFile: generatedLoading?.targetFile || null,
        loadingCode: generatedLoading?.code || null,
        token,
        templateName: selectedTemplate,
        theme: selectedTheme,
        detection: generatedCode.detection,
      };

      sessionStorage.setItem(
        "nothify_sandbox_request",
        JSON.stringify(payload),
      );

      if (previewWindow) {
        previewWindow.location.href = "/preview/generated";
      } else {
        toast.error("Popup blocked — allow popups for this site to preview");
      }
    } catch (error) {
      console.error("Preview error:", error);
      toast.error("Failed to start preview");
      previewWindow?.close();
    }
  };

  const handleCreatePR = async () => {
    if (!generatedCode) return;
    setActiveDialog(null);
    setIsProcessing(true);
    setLoaderType("pr_creation");

    try {
      const needsFork = needsForkRequired();
      let repoFullName = selectedRepo || url.replace("github.com/", "");
      let [owner, repo] = repoFullName.split("/");

      const token = await authService.getGitHubToken();
      const template = templates.find((t) => t.id === selectedTemplate);

      if (needsFork && user) {
        const forkResponse = await fetch("/api/github/fork", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ owner, repo, token }),
        });
        if (!forkResponse.ok) throw new Error("Failed to fork repository");
        owner = (await forkResponse.json()).owner.login;
        sessionStorage.removeItem("nothify_needs_fork");
      }

      const response = await fetch("/api/github/create-pr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          owner,
          repo,
          code: generatedCode.code,
          targetFile: generatedCode.targetFile,
          errorCode: generatedError?.code || null,
          errorTargetFile: generatedError?.targetFile || null,
          loadingCode: generatedLoading?.code || null,
          loadingTargetFile: generatedLoading?.targetFile || null,
          token,
          templateName: template?.name || selectedTemplate,
          theme: selectedTheme,
        }),
      });

      if (!response.ok)
        throw new Error((await response.json()).error || "Failed to create PR");

      const data = await response.json();
      setPrResult(data);
      setLoaderType(null);
      setActiveDialog("pr_success");
      setIsProcessing(false);
      toast.success("Pull Request created successfully!");
    } catch (error) {
      console.error("Error creating PR:", error);
      setPrResult({ error: error.message });
      setLoaderType(null);
      setActiveDialog("pr_error");
      setIsProcessing(false);
      toast.error("Failed to create PR: " + error.message);
    }
  };

  const handleSubmit = () => {
    if (!canSubmit || isProcessing) return;
    if (repoStatus === "private" && !user) return;
    setIsProcessing(true);
    setLoaderType("initial_detection");
    inputRef.current?.setAttribute("readonly", "readonly");
  };

  const handleConnectGitHub = async () => {
    try {
      setIsAuthLoading(true);
      setLoaderType("github_auth");

      if (generatedCode && url) {
        sessionStorage.setItem(
          "nothify_pending_pr",
          JSON.stringify({
            url,
            repoData,
            detectionResult,
            generatedCode,
            selectedTemplate,
            selectedTheme,
            repoStatus,
          }),
        );
      }

      toast.loading("Connecting to GitHub...");
      await authService.loginWithGitHub();
    } catch (error) {
      console.error("GitHub auth error:", error);
      setIsAuthLoading(false);
      setLoaderType(null);
      toast.error("Failed to connect to GitHub");
    }
  };

  const handleLogout = async () => {
    try {
      await authService.logout();
      setUser(null);
      setRepos([]);
      setGithubLogin(null);
      setSelectedRepo("");
      setUrl("");
      setIsValid(false);
      setRepoStatus(null);
      setRepoData(null);
      setIsProcessing(false);
      setLoaderType(null);
      setGenerateBoth(false);
      setGenerateLoading(false);
      resetGeneration();
      sessionStorage.removeItem("nothify_needs_fork");
      sessionStorage.removeItem("nothify_auto_select_repo");
      sessionStorage.removeItem("nothify_pending_dialog");
      toast.info("Logged out successfully");
    } catch (error) {
      console.error("Logout error:", error);
      toast.error("Failed to logout");
    }
  };

  const handleCancelDialog = (dialogType) => {
    setActiveDialog(null);

    if (dialogType === "overwrite_confirm") {
      setDetectionResult(null);
      setSelectedTemplate(null);
      setSelectedTheme("dark");
      setShowTemplateSelector(true);
      setIsProcessing(false);
      inputRef.current?.removeAttribute("readonly");
    } else if (dialogType === "private_auth" || dialogType === "not_nextjs") {
      if (!user) {
        setUrl("");
        setSelectedRepo("");
      }
      setIsValid(false);
      setRepoStatus(null);
      setRepoData(null);
      setShowTemplateSelector(false);
      setSelectedTemplate(null);
      setSelectedTheme("dark");
    }
  };

  const needsForkRequired = () => {
    if (!user) return false;
    if (sessionStorage.getItem("nothify_needs_fork")) return true;
    if (!githubLogin) return false; // don't guess before we actually know

    const ownerFrom = (str) => str?.split("/")[0]?.toLowerCase();

    if (selectedRepo)
      return ownerFrom(selectedRepo) !== githubLogin.toLowerCase();

    if (url) {
      const fullUrl = url.startsWith("https://") ? url : `https://${url}`;
      const match = fullUrl.match(/github\.com\/([^/]+)/);
      if (match) return match[1].toLowerCase() !== githubLogin.toLowerCase();
    }
    return false;
  };

  const renderGenerateOptions = () => {
    if (!detectionResult) return null;
    const isAppRouter = detectionResult.router === "app";

    const items = [
      {
        key: "404",
        label: isAppRouter ? "not-found.tsx" : "404.tsx",
        locked: true,
        checked: true,
        overwrite: detectionResult.has404,
        onToggle: null,
      },
      {
        key: "error",
        label: isAppRouter ? "error.tsx" : "_error.tsx",
        locked: false,
        checked: generateBoth,
        overwrite: detectionResult.hasError,
        onToggle: () => setGenerateBoth((v) => !v),
      },
      ...(isAppRouter
        ? [
            {
              key: "loading",
              label: "loading.tsx",
              locked: false,
              checked: generateLoading,
              overwrite: detectionResult.hasLoading,
              onToggle: () => setGenerateLoading((v) => !v),
            },
          ]
        : []),
    ];

    return (
      <div className="space-y-1.5">
        <p className="text-xs text-neutral-400 dark:text-neutral-500">
          {isAppRouter ? "App Router" : "Pages Router"} ·{" "}
          {detectionResult.language === "ts" ? "TS" : "JS"} ·{" "}
          {detectionResult.cssFramework}
        </p>
        <div className="flex flex-wrap items-center gap-1.5">
          {items.map((item) => (
            <button
              key={item.key}
              type="button"
              disabled={item.locked}
              onClick={item.onToggle ?? undefined}
              className={`h-6 rounded-full px-2.5 text-[11px] font-medium border transition-colors duration-150 ${
                item.locked || item.checked
                  ? "bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 border-transparent"
                  : "bg-transparent text-neutral-500 dark:text-neutral-400 border-neutral-300 dark:border-neutral-700 hover:border-neutral-400 dark:hover:border-neutral-600"
              } ${item.locked ? "cursor-default" : "cursor-pointer"}`}
            >
              {item.label}
              {item.overwrite && (item.checked || item.locked) && (
                <span className="ml-1 opacity-60">· overwrite</span>
              )}
            </button>
          ))}
        </div>
      </div>
    );
  };

  const renderNextVersionBadge = () =>
    activeNextVersion &&
    latestNextVersion && (
      <div className="flex items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400 shrink-0">
        <span>Next.js {activeNextVersion}</span>
        <span>·</span>
        {activeNextVersion === latestNextVersion ? (
          <span className="text-green-600 dark:text-green-400">up to date</span>
        ) : (
          <>
            <span className="text-amber-600 dark:text-amber-400">
              {latestNextVersion} available
            </span>
            <button
              onClick={() => {
                navigator.clipboard.writeText("npm install next@latest");
                toast.success("npm install next@latest copied");
              }}
              className="cursor-pointer p-1 rounded hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
              title="Copy upgrade command"
            >
              <Copy size={12} />
            </button>
          </>
        )}
      </div>
    );

  const renderMonorepoSelector = () =>
    monorepoApps &&
    !selectedMonorepoApp &&
    !isProcessing && (
      <div className="space-y-2">
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          Monorepo detected. Select the Next.js app:
        </p>
        <Select
          onValueChange={(val) => {
            selectedMonorepoAppRef.current = val;
            setSelectedMonorepoApp(val);
            setMonorepoApps(null);
            setShowTemplateSelector(true);
          }}
        >
          <SelectTrigger className="h-10 bg-neutral-50 dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800">
            <SelectValue placeholder="Select an app" />
          </SelectTrigger>
          <SelectContent>
            {monorepoApps.map((app) => (
              <SelectItem key={app} value={app}>
                {app}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    );

  const renderTemplatePicker = () => (
    <>
      <div className="flex items-center justify-between gap-3 flex-wrap">
        {renderGenerateOptions()}
        {renderNextVersionBadge()}
      </div>
      <TemplateSelector
        onSelect={handleTemplateSelect}
        selectedTemplate={selectedTemplate}
        selectedTheme={selectedTheme}
        onThemeChange={setSelectedTheme}
        onClose={() => setShowTemplateSelector(false)}
      />
    </>
  );

  const renderDialogs = () => {
    if (loaderType) return null;

    switch (activeDialog) {
      case "overwrite_confirm":
        return (
          <OverwriteDialog
            detectionResult={detectionResult}
            onConfirm={handleOverwriteConfirm}
            onCancel={() => handleCancelDialog("overwrite_confirm")}
          />
        );
      case "pr_confirm":
        return (
          <PRConfirmDialog
            generatedCode={generatedCode}
            generatedError={generatedError}
            generatedLoading={generatedLoading}
            user={user}
            needsFork={needsForkRequired()}
            isAuthLoading={isAuthLoading}
            selectedTemplate={selectedTemplate}
            selectedTheme={selectedTheme}
            onPreview={handlePreview}
            onCancel={() => {
              setActiveDialog(null);
              setGeneratedCode(null);
              setGeneratedError(null);
              setGeneratedLoading(null);
              setSelectedTemplate(null);
              setSelectedTheme("dark");
              setShowTemplateSelector(true);
              setIsProcessing(false);
              sessionStorage.removeItem("nothify_needs_fork");
            }}
            onDownload={handleDownloadCode}
            onCreatePR={handleCreatePR}
            onConnectGitHub={handleConnectGitHub}
          />
        );
      case "private_auth":
        return (
          <PrivateAuthDialog
            isAuthLoading={isAuthLoading}
            onCancel={() => handleCancelDialog("private_auth")}
            onConnect={handleConnectGitHub}
          />
        );
      case "not_nextjs":
        return (
          <NotNextJsDialog
            detectionResult={detectionResult}
            onClose={() => handleCancelDialog("not_nextjs")}
          />
        );
      case "pr_success":
        return prResult && !prResult.error ? (
          <PRSuccessDialog
            prResult={prResult}
            onClose={() => setActiveDialog(null)}
          />
        ) : null;
      case "pr_error":
        return prResult?.error ? (
          <PRErrorDialog
            error={prResult.error}
            onClose={() => setActiveDialog(null)}
          />
        ) : null;
      default:
        return null;
    }
  };

  const renderLoader = () => {
    if (!repoData) return null;

    const activeApp = selectedMonorepoAppRef.current || selectedMonorepoApp;
    const loaderPkg = activeApp
      ? (repoData.subPackageJsons?.[activeApp] ?? repoData.packageJson)
      : repoData.packageJson;
    const detector = new RepoDetector(repoData.tree, loaderPkg, activeApp);

    const prSteps = (needsFork) => [
      ...(needsFork ? ["Forking repository to your account..."] : []),
      "Preparing Pull Request...",
      "Creating new branch...",
      "Committing 404 page...",
      ...(generatedError ? ["Committing error page..."] : []),
      ...(generatedLoading ? ["Committing loading page..."] : []),
      "Opening Pull Request...",
      "✓ Pull Request created successfully",
    ];

    switch (loaderType) {
      case "initial_detection":
        return (
          <AILinearLoader
            steps={generateDetectionSteps(detector, false)}
            active
            onDone={handleInitialDetectionComplete}
          />
        );
      case "overwrite_generation":
        return (
          <AILinearLoader
            steps={generateDetectionSteps(detector, true)}
            active
            onDone={handleOverwriteComplete}
          />
        );
      case "pr_creation":
        return (
          <AILinearLoader
            steps={prSteps(sessionStorage.getItem("nothify_needs_fork"))}
            active
            onDone={() => {}}
          />
        );
      case "github_auth":
        return (
          <AILinearLoader
            steps={[
              "Connecting to GitHub...",
              "Authenticating your account...",
              "✓ Redirecting to GitHub",
            ]}
            active
            onDone={() => {}}
          />
        );
      case "generating":
        return (
          <AILinearLoader
            steps={[
              "Preparing component structure...",
              "Generating 404 page code...",
              ...(generateBoth ? ["Generating error page code..."] : []),
              ...(generateLoading
                ? ["Generating loading skeleton code..."]
                : []),
              "✓ All files ready",
            ]}
            active
            onDone={() => {}}
          />
        );
      default:
        return null;
    }
  };

  const activeNextVersion = selectedMonorepoApp
    ? repoData?.subNextVersions?.[selectedMonorepoApp]
    : repoData?.nextVersion;

  const canSubmit =
    isValid &&
    selectedTemplate &&
    (repoStatus === "public" || (repoStatus === "private" && user));

  const showUserTemplatePicker =
    showTemplateSelector &&
    selectedRepo &&
    !isProcessing &&
    !selectedTemplate &&
    !loaderType;

  const showGuestTemplatePicker =
    showTemplateSelector &&
    !user &&
    isValid &&
    repoStatus === "public" &&
    !isProcessing &&
    !selectedTemplate &&
    !loaderType;

  return (
    <div className="min-h-screen flex flex-col bg-neutral-50 dark:bg-neutral-950 px-4">
      <div className="flex-1 flex items-center justify-center">
        <div className="w-full max-w-172.5 space-y-4">
          <div className="my-4 sm:my-6 text-center space-y-2 sm:space-y-3 px-4">
            <div className="flex items-center justify-center gap-1.5 sm:gap-2">
              <Image
                src="/favicon.ico"
                alt="Nothify logo"
                width={28}
                height={28}
                priority
                className="dark:invert w-6 h-6 sm:w-8 sm:h-8"
              />
              <h1 className="text-lg sm:text-xl font-semibold text-neutral-900 dark:text-neutral-100">
                Nothify
              </h1>
            </div>

            <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 max-w-xs sm:max-w-md mx-auto leading-relaxed">
              Paste a Next.js repo and Nothify detects your stack, generates
              matching 404, error, and loading pages, then opens a PR.
            </p>

            <div className="flex flex-wrap justify-center gap-1 sm:gap-1.5 text-[10px] sm:text-xs text-neutral-500 dark:text-neutral-400">
              {FEATURE_CHIPS.map((item) => (
                <span
                  key={item}
                  className="rounded-full bg-neutral-100 dark:bg-neutral-800 px-2 py-0.5 sm:px-2.5 sm:py-1"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-col items-center gap-2 text-center text-xs text-neutral-500 dark:text-neutral-400 px-3">
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <span>Also available as an agent skill</span>
              <span className="hidden sm:inline">·</span>
              <a
                href="https://skills.sh/AbhiVarde/nothify-skill"
                target="_blank"
                rel="noreferrer"
                className="underline underline-offset-4 hover:text-neutral-700 dark:hover:text-neutral-300"
              >
                skills.sh
              </a>
            </div>
            <div className="flex w-full max-w-full items-center justify-center gap-2 sm:w-auto">
              <code className="min-w-0 flex-1 overflow-x-auto rounded bg-neutral-100 px-2 py-1 text-[11px] text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300 sm:flex-none sm:text-xs">
                npx skills add AbhiVarde/nothify-skill
              </code>
              <button
                onClick={(e) => {
                  navigator.clipboard.writeText(
                    "npx skills add AbhiVarde/nothify-skill",
                  );
                  const btn = e.currentTarget;
                  const copyIcon = btn.querySelector(".icon-copy");
                  const checkIcon = btn.querySelector(".icon-check");
                  copyIcon.classList.add("hidden");
                  checkIcon.classList.remove("hidden");
                  setTimeout(() => {
                    copyIcon.classList.remove("hidden");
                    checkIcon.classList.add("hidden");
                  }, 1500);
                }}
                className="shrink-0 rounded p-1.5 cursor-pointer"
                title="Copy install command"
              >
                <Copy size={14} className="icon-copy" />
                <Check
                  size={14}
                  className="icon-check hidden text-green-600 dark:text-green-500"
                />
              </button>
            </div>
          </div>

          {user && (
            <div className="flex items-center justify-between gap-2 sm:gap-3">
              <Breadcrumb>
                <BreadcrumbList className="gap-1.5 sm:gap-2 flex-nowrap">
                  <BreadcrumbItem className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                    <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-neutral-200 dark:bg-neutral-800 flex items-center justify-center shrink-0">
                      <User className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-neutral-600 dark:text-neutral-400" />
                    </div>
                  </BreadcrumbItem>
                  <BreadcrumbItem className="min-w-0">
                    <BreadcrumbLink className="text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 cursor-pointer text-xs sm:text-sm truncate max-w-20 sm:max-w-none inline-block align-bottom">
                      {user.name || user.email?.split("@")[0] || "User"}
                    </BreadcrumbLink>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator className="text-neutral-500 dark:text-neutral-600 shrink-0">
                    &gt;
                  </BreadcrumbSeparator>
                  <BreadcrumbItem className="shrink-0">
                    <BreadcrumbPage className="text-neutral-900 dark:text-neutral-100 text-xs sm:text-sm">
                      <span className="hidden sm:inline">
                        Select Repository
                      </span>
                      <span className="sm:hidden">Repository</span>
                    </BreadcrumbPage>
                  </BreadcrumbItem>
                </BreadcrumbList>
              </Breadcrumb>
              <Button
                onClick={handleLogout}
                variant="ghost"
                size="sm"
                className="text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 shrink-0 h-8 w-8 sm:h-9 sm:w-9 p-0"
              >
                <LogOut className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </Button>
            </div>
          )}

          {user ? (
            <>
              <Select value={selectedRepo} onValueChange={handleRepoSelect}>
                <SelectTrigger className="h-9 sm:h-10 bg-neutral-50 dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 text-sm">
                  <div className="flex items-center gap-2 min-w-0">
                    <Github className="w-4 h-4 text-neutral-600 dark:text-neutral-400 shrink-0" />
                    <SelectValue
                      placeholder="Select a repository"
                      className="truncate"
                    />
                  </div>
                </SelectTrigger>
                <SelectContent className="max-h-70">
                  {isRepoLoading && (
                    <div className="px-3 py-2 text-xs sm:text-sm text-neutral-500 dark:text-neutral-400">
                      Loading repositories…
                    </div>
                  )}
                  {repos.map((repo) => (
                    <SelectItem key={repo.id} value={repo.full_name}>
                      <div className="flex items-center justify-between w-full gap-2 min-w-0">
                        <span className="truncate text-xs sm:text-sm">
                          {repo.full_name}
                        </span>
                        {repo.private && (
                          <span className="text-[10px] sm:text-xs text-neutral-400 dark:text-neutral-500 shrink-0">
                            Private
                          </span>
                        )}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {renderMonorepoSelector()}
              {showUserTemplatePicker && renderTemplatePicker()}
            </>
          ) : (
            <div className="relative">
              <div className="absolute left-3 top-1/2 z-10 flex -translate-y-1/2 items-center gap-1.5 text-neutral-400 pointer-events-none">
                <Globe className="w-4 h-4 text-neutral-400 dark:text-neutral-500 shrink-0" />
                <span className="text-sm text-neutral-400 dark:text-neutral-500 whitespace-nowrap">
                  https://
                </span>
              </div>
              <Input
                ref={inputRef}
                type="text"
                placeholder="github.com/user/repo"
                value={url}
                onChange={handleInputChange}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && canSubmit && !isProcessing)
                    handleSubmit();
                }}
                disabled={isProcessing}
                readOnly={isProcessing}
                className="h-10 pl-22 pr-11 text-sm rounded-md border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 shadow-none transition-colors focus:border-neutral-400 dark:focus:border-neutral-600 focus:ring-0 cursor-text"
              />
              <Button
                onClick={handleSubmit}
                type="button"
                size="icon-sm"
                variant={canSubmit ? "default" : "outline"}
                disabled={!canSubmit || isProcessing}
                className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer h-7 w-7"
              >
                <CornerDownLeft className="w-3.5 h-3.5" />
              </Button>
            </div>
          )}

          {!user && renderMonorepoSelector()}
          {showGuestTemplatePicker && renderTemplatePicker()}

          {renderLoader()}
          {renderDialogs()}
        </div>
      </div>

      <footer className="mt-6 pb-4 px-4">
        <div className="text-center text-[11px] sm:text-sm text-neutral-500 dark:text-neutral-400 space-y-1 sm:space-y-2 leading-relaxed">
          <p>
            Built with&nbsp;
            <a
              href="https://appwrite.io"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-4 hover:text-neutral-700 dark:hover:text-neutral-300 whitespace-nowrap"
            >
              Appwrite
            </a>
            ,&nbsp;
            <a
              href="https://ui.shadcn.com"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-4 hover:text-neutral-700 dark:hover:text-neutral-300 whitespace-nowrap"
            >
              shadcn/ui
            </a>
            &nbsp;·&nbsp;AI by&nbsp;
            <a
              href="https://groq.com"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-4 hover:text-neutral-700 dark:hover:text-neutral-300 whitespace-nowrap"
            >
              Groq
            </a>
            &nbsp;·&nbsp;routed via&nbsp;
            <a
              href="https://vercel.com/docs/ai-gateway"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-4 hover:text-neutral-700 dark:hover:text-neutral-300 whitespace-nowrap"
            >
              AI Gateway
            </a>
          </p>
          <p>
            Deployed on&nbsp;
            <a
              href="https://vercel.com"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-4 hover:text-neutral-700 dark:hover:text-neutral-300 whitespace-nowrap"
            >
              Vercel
            </a>
            &nbsp;·&nbsp;built and maintained by&nbsp;
            <a
              href="https://x.com/varde_abhi"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-4 hover:text-neutral-700 dark:hover:text-neutral-300 whitespace-nowrap"
            >
              Abhi Varde
            </a>
          </p>
          <p>
            Also check out the open-source animated UI library&nbsp;
            <a
              href="https://syncui.design"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-4 hover:text-neutral-700 dark:hover:text-neutral-300 whitespace-nowrap"
            >
              Sync UI
            </a>
            .
          </p>
        </div>
      </footer>

      <div className="fixed top-3 right-3 sm:top-4 sm:right-4 z-50 flex items-center gap-1 sm:gap-2 text-sm text-muted-foreground rounded-full bg-neutral-100/80 dark:bg-white/5 backdrop-blur-sm px-2 py-1 sm:px-2.5">
        <a
          href="https://github.com/sponsors/AbhiVarde"
          target="_blank"
          rel="noopener noreferrer"
          className="group flex items-center gap-1 transition-colors hover:text-foreground px-1 sm:px-0"
        >
          <Heart className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          <span className="hidden sm:inline">Sponsor</span>
          <ChevronRight className="hidden sm:inline-block h-4 w-4 translate-x-0 transition-transform duration-200 group-hover:translate-x-1" />
        </a>
        <a
          href="https://buymeacoffee.com/abhivarde9h"
          target="_blank"
          rel="noopener noreferrer"
          className="group flex items-center gap-1 transition-colors hover:text-foreground px-1 sm:px-0"
        >
          <Coffee className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          <span className="hidden sm:inline">Coffee</span>
          <ChevronRight className="hidden sm:inline-block h-4 w-4 translate-x-0 transition-transform duration-200 group-hover:translate-x-1" />
        </a>
        <button
          onClick={() => router.push("/chat")}
          className="group flex items-center gap-1 transition-colors hover:text-foreground bg-transparent border-0 cursor-pointer px-1 sm:px-0"
        >
          <WandSparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          <span className="hidden sm:inline">Ask AI</span>
          <ChevronRight className="hidden sm:inline-block h-4 w-4 translate-x-0 transition-transform duration-200 group-hover:translate-x-1" />
        </button>
        <ThemeToggle />
      </div>
    </div>
  );
}
