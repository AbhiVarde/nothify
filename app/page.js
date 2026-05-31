"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { authService } from "@/lib/auth";
import { RepoDetector } from "@/lib/repo-detector";
import { templates } from "@/templates/404";
import {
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

export default function Home() {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [isValid, setIsValid] = useState(false);
  const [repoStatus, setRepoStatus] = useState(null);
  const [user, setUser] = useState(null);
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const inputRef = useRef(null);

  const [repos, setRepos] = useState([]);
  const [selectedRepo, setSelectedRepo] = useState("");
  const [isRepoLoading, setIsRepoLoading] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [selectedTheme, setSelectedTheme] = useState("dark");
  const [showTemplateSelector, setShowTemplateSelector] = useState(false);

  const [repoData, setRepoData] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [generatedCode, setGeneratedCode] = useState(null);
  const [generatedError, setGeneratedError] = useState(null);
  const [generateBoth, setGenerateBoth] = useState(false);
  const [prResult, setPrResult] = useState(null);
  const [monorepoApps, setMonorepoApps] = useState(null);
  const [selectedMonorepoApp, setSelectedMonorepoApp] = useState(null);
  const selectedMonorepoAppRef = useRef(null);

  const [activeDialog, setActiveDialog] = useState(null);
  const [detectionResult, setDetectionResult] = useState(null);
  const [loaderType, setLoaderType] = useState(null);

  const [latestNextVersion, setLatestNextVersion] = useState(null);

  const githubRepoRegex = /^https?:\/\/github\.com\/([\w-]+)\/([\w.-]+)$/;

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
    if (repos.length > 0) {
      const autoSelectRepo = sessionStorage.getItem("nothify_auto_select_repo");
      if (autoSelectRepo) {
        sessionStorage.removeItem("nothify_auto_select_repo");
        const matchingRepo = repos.find((r) => r.full_name === autoSelectRepo);
        if (matchingRepo) {
          setSelectedRepo(matchingRepo.full_name);
        } else {
          sessionStorage.setItem("nothify_needs_fork", autoSelectRepo);
        }
      }
    }
  }, [repos]);

  useEffect(() => {
    const pendingDialog = sessionStorage.getItem("nothify_pending_dialog");
    if (pendingDialog && repos.length > 0) {
      sessionStorage.removeItem("nothify_pending_dialog");
      setActiveDialog("pr_confirm");
    }
  }, [repos]);

  const checkUser = async () => {
    try {
      const currentUser = await authService.getCurrentUser();
      if (currentUser) {
        setUser(currentUser);
        await authService.handleOAuthCallback();

        const isNewLogin = sessionStorage.getItem("nothify_pending_dialog");
        if (isNewLogin) {
          toast.success("Connected to GitHub successfully");
        }

        const pendingPR = sessionStorage.getItem("nothify_pending_pr");
        if (pendingPR) {
          try {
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
              const [, owner, repo] = match;
              const repoFullName = `${owner}/${repo}`;
              sessionStorage.setItem("nothify_auto_select_repo", repoFullName);
              sessionStorage.setItem("nothify_pending_dialog", "pr_confirm");
            }

            setActiveDialog("pr_confirm");
          } catch (err) {
            console.error("Error restoring state:", err);
          }
        }
      }
    } catch (error) {
      console.error("Error checking user:", error);
    }
  };

  const fetchRepos = async () => {
    try {
      setIsRepoLoading(true);
      const token = await authService.getGitHubToken();
      if (!token) {
        toast.error("Failed to get GitHub token");
        return;
      }

      const res = await fetch("/api/github/repos", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) throw new Error("Failed to fetch repositories");

      const data = await res.json();
      setRepos(data);
    } catch (error) {
      console.error("Repo fetch error:", error);
      toast.error("Failed to load repositories");
    } finally {
      setIsRepoLoading(false);
    }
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

    const match = fullUrl.match(githubRepoRegex);
    const [, owner, repo] = match;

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
        if (response.status === 404) {
          toast.error("Repository not found");
        } else {
          toast.error("Failed to validate repository");
        }
        return;
      }

      const data = await response.json();
      setRepoStatus(data.status);
      setRepoData(data);

      const detector = new RepoDetector(data.tree, data.packageJson);

      const monoapps = detector.detectMonorepoApps();
      if (monoapps) {
        setMonorepoApps(monoapps);
        setSelectedMonorepoApp(null);
        setShowTemplateSelector(false);
        setActiveDialog(null);
        return;
      }

      if (!detector.isNextJs()) {
        setRepoStatus("not_nextjs");
        setShowTemplateSelector(false);
        setActiveDialog("not_nextjs");
        return;
      }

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
    setSelectedTemplate(null);
    setSelectedTheme("dark");
    setActiveDialog(null);
    setGeneratedCode(null);
    setGeneratedError(null);
    setPrResult(null);
    setDetectionResult(null);
    setMonorepoApps(null);
    setSelectedMonorepoApp(null);

    await validateAndCheckRepo(val);
  };

  const handleRepoSelect = async (repoFullName) => {
    setSelectedRepo(repoFullName);
    setIsValid(true);
    setSelectedTemplate(null);
    setSelectedTheme("dark");
    setActiveDialog(null);
    setGeneratedCode(null);
    setGeneratedError(null);
    setPrResult(null);
    setDetectionResult(null);
    setMonorepoApps(null);
    setSelectedMonorepoApp(null);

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

      const detector = new RepoDetector(data.tree, data.packageJson);

      const monoapps = detector.detectMonorepoApps();
      if (monoapps) {
        setMonorepoApps(monoapps);
        setSelectedMonorepoApp(null);
        setShowTemplateSelector(false);
        setActiveDialog(null);
        return;
      }

      if (!detector.isNextJs()) {
        setRepoStatus("not_nextjs");
        setShowTemplateSelector(false);
        setActiveDialog("not_nextjs");
        return;
      }

      setShowTemplateSelector(true);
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

    const lang = detector.detectLanguage();
    steps.push(
      lang === "ts" ? "✓ TypeScript detected" : "✓ JavaScript detected",
    );
    steps.push("Scanning CSS framework...");

    const css = detector.detectCSSFramework();
    steps.push(css ? `✓ ${css} detected` : "✓ Plain CSS detected");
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

  const generateCode = async (detection) => {
    if (!selectedTemplate) {
      console.error("No template selected");
      return;
    }

    if (detection.error) {
      console.error("Detection error:", detection.error);
      setIsProcessing(false);
      if (inputRef.current) inputRef.current.removeAttribute("readonly");
      return;
    }

    try {
      const template = templates.find((t) => t.id === selectedTemplate);
      if (!template) throw new Error("Template not found");

      const [notFoundResponse, errorResponse] = await Promise.all([
        fetch("/api/generate-404", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            template: selectedTemplate,
            theme: selectedTheme,
            detection,
            templateCode: template.component.toString(),
          }),
        }),
        generateBoth && detection.errorTargetFile
          ? fetch("/api/generate-error", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                template: selectedTemplate,
                theme: selectedTheme,
                detection,
                templateCode: template.component.toString(),
              }),
            })
          : Promise.resolve(null),
      ]);

      if (!notFoundResponse.ok) throw new Error("Failed to generate 404 code");

      const notFoundData = await notFoundResponse.json();
      setGeneratedCode(notFoundData);

      if (errorResponse?.ok) {
        const errorData = await errorResponse.json();
        setGeneratedError(errorData);
      }

      setIsProcessing(false);
      if (inputRef.current) inputRef.current.removeAttribute("readonly");
      setActiveDialog("pr_confirm");
    } catch (error) {
      console.error("Error generating code:", error);
      setIsProcessing(false);
      if (inputRef.current) inputRef.current.removeAttribute("readonly");
    }
  };

  const handleTemplateSelect = (templateId, theme = "dark") => {
    setSelectedTemplate(templateId);
    setSelectedTheme(theme);
    setShowTemplateSelector(false);
    setIsProcessing(true);
    setLoaderType("initial_detection");
    if (inputRef.current) inputRef.current.setAttribute("readonly", "readonly");
  };

  const handleInitialDetectionComplete = () => {
    if (!repoData) return;

    const activeApp = selectedMonorepoAppRef.current || selectedMonorepoApp;
    const subPkg =
      activeApp && repoData.subPackageJsons?.[activeApp]
        ? repoData.subPackageJsons[activeApp]
        : repoData.packageJson;

    const detector = new RepoDetector(repoData.tree, subPkg, activeApp);
    const result = detector.detect();

    setDetectionResult(result);

    if (result.error || !result.router) {
      setIsProcessing(false);
      setLoaderType(null);
      setActiveDialog("not_nextjs");
      if (inputRef.current) inputRef.current.removeAttribute("readonly");
      return;
    }

    if (result.has404) {
      setLoaderType(null);
      setActiveDialog("overwrite_confirm");
      setIsProcessing(false);
      if (inputRef.current) inputRef.current.removeAttribute("readonly");
    } else {
      setLoaderType(null);
      generateCode(result);
    }
  };

  const handleOverwriteConfirm = () => {
    setActiveDialog(null);
    setIsProcessing(true);
    setLoaderType("overwrite_generation");
    if (inputRef.current) inputRef.current.setAttribute("readonly", "readonly");
  };

  const handleOverwriteComplete = () => {
    setLoaderType(null);

    if (!detectionResult) {
      console.error("No detection result available");
      setIsProcessing(false);
      if (inputRef.current) inputRef.current.removeAttribute("readonly");
      return;
    }

    setTimeout(() => {
      generateCode(detectionResult);
    }, 100);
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

  const handleCreatePR = async () => {
    if (!generatedCode) return;

    setActiveDialog(null);
    setIsProcessing(true);
    setLoaderType("pr_creation");

    try {
      const needsFork = sessionStorage.getItem("nothify_needs_fork");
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

        const forkData = await forkResponse.json();
        owner = forkData.owner.login;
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
          token,
          templateName: template?.name || selectedTemplate,
          theme: selectedTheme,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to create PR");
      }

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
    const canSubmit =
      isValid &&
      selectedTemplate &&
      (repoStatus === "public" || (repoStatus === "private" && user));

    if (!canSubmit || isProcessing) return;
    if (repoStatus === "private" && !user) return;

    setIsProcessing(true);
    setLoaderType("initial_detection");
    if (inputRef.current) inputRef.current.setAttribute("readonly", "readonly");
  };

  const handleConnectGitHub = async () => {
    try {
      setIsAuthLoading(true);
      setLoaderType("github_auth");

      if (generatedCode && url) {
        const currentState = {
          url,
          repoData,
          detectionResult,
          generatedCode,
          selectedTemplate,
          selectedTheme,
          repoStatus,
        };
        sessionStorage.setItem(
          "nothify_pending_pr",
          JSON.stringify(currentState),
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
      setSelectedRepo("");
      setUrl("");
      setIsValid(false);
      setRepoStatus(null);
      setRepoData(null);
      setActiveDialog(null);
      setDetectionResult(null);
      setGeneratedCode(null);
      setGeneratedError(null);
      setPrResult(null);
      setSelectedTemplate(null);
      setSelectedTheme("dark");
      setShowTemplateSelector(false);
      setIsProcessing(false);
      setLoaderType(null);
      setGenerateBoth(false);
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
      if (inputRef.current) inputRef.current.removeAttribute("readonly");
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

    const needsForkFlag = sessionStorage.getItem("nothify_needs_fork");
    if (needsForkFlag) return true;

    let userGitHubLogin = null;

    if (repos.length > 0) {
      userGitHubLogin = repos[0].full_name.split("/")[0];
    }

    if (!userGitHubLogin) {
      userGitHubLogin = user.login || user.name;
    }

    if (selectedRepo) {
      const [owner] = selectedRepo.split("/");
      return owner.toLowerCase() !== userGitHubLogin?.toLowerCase();
    }

    if (url) {
      const fullUrl = url.startsWith("https://") ? url : `https://${url}`;
      const match = fullUrl.match(/github\.com\/([^/]+)/);
      if (match) {
        return match[1].toLowerCase() !== userGitHubLogin?.toLowerCase();
      }
    }

    return false;
  };

  const renderErrorToggle = () => (
    <label className="flex items-center gap-2 text-sm text-neutral-500 dark:text-neutral-400 cursor-pointer select-none">
      <input
        type="checkbox"
        checked={generateBoth}
        onChange={(e) => setGenerateBoth(e.target.checked)}
        className="rounded border-neutral-300 dark:border-neutral-700"
      />
      Also generate{" "}
      <code className="text-xs bg-neutral-100 dark:bg-neutral-800 px-1.5 py-0.5 rounded">
        error.tsx
      </code>
    </label>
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
            user={user}
            needsFork={needsForkRequired()}
            isAuthLoading={isAuthLoading}
            selectedTemplate={selectedTemplate}
            selectedTheme={selectedTheme}
            onCancel={() => {
              setActiveDialog(null);
              setGeneratedCode(null);
              setGeneratedError(null);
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
    const loaderPkg =
      activeApp && repoData.subPackageJsons?.[activeApp]
        ? repoData.subPackageJsons[activeApp]
        : repoData.packageJson;

    const detector = new RepoDetector(repoData.tree, loaderPkg, activeApp);

    switch (loaderType) {
      case "initial_detection":
        return (
          <AILinearLoader
            steps={generateDetectionSteps(detector, false)}
            active={true}
            onDone={handleInitialDetectionComplete}
          />
        );

      case "overwrite_generation":
        return (
          <AILinearLoader
            steps={generateDetectionSteps(detector, true)}
            active={true}
            onDone={handleOverwriteComplete}
          />
        );

      case "pr_creation":
        const needsForkForLoader = sessionStorage.getItem("nothify_needs_fork");
        return (
          <AILinearLoader
            steps={
              needsForkForLoader
                ? [
                    "Forking repository to your account...",
                    "Preparing Pull Request...",
                    "Creating new branch...",
                    "Committing 404 page...",
                    ...(generatedError ? ["Committing error page..."] : []),
                    "Opening Pull Request...",
                    "✓ Pull Request created successfully",
                  ]
                : [
                    "Preparing Pull Request...",
                    "Creating new branch...",
                    "Committing 404 page...",
                    ...(generatedError ? ["Committing error page..."] : []),
                    "Opening Pull Request...",
                    "✓ Pull Request created successfully",
                  ]
            }
            active={true}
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
            active={true}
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

  return (
    <div className="min-h-screen flex flex-col bg-neutral-50 dark:bg-neutral-950 px-4">
      <div className="flex-1 flex items-center justify-center">
        <div className="w-full max-w-172.5 space-y-4">
          <div className="my-6 text-center space-y-3">
            <div className="flex items-center justify-center gap-2">
              <Image
                src="/favicon.ico"
                alt="Nothify logo"
                width={32}
                height={32}
                priority
                className="dark:invert"
              />
              <h1 className="text-xl font-semibold text-neutral-900 dark:text-neutral-100">
                Nothify
              </h1>
            </div>

            <p className="text-sm text-neutral-600 dark:text-neutral-400 mx-auto leading-relaxed">
              Autonomous 404 page generator for Next.js repositories. Paste any
              GitHub repo, choose a template, and Nothify detects your setup,
              generates the code, and opens a pull request even for repos you
              don't own.
            </p>

            <div className="flex flex-wrap justify-center gap-2 text-xs text-neutral-500 dark:text-neutral-400 mx-auto">
              {[
                "Auto-Detects Setup",
                "Next.js Version Check",
                "App & Pages Router",
                "TypeScript & JavaScript",
                "Tailwind · MUI · CSS",
                "Monorepo Support",
                "error.tsx Generation",
                "Smart Overwrite",
                "Live Code Preview",
                "Public & Private Repos",
                "Auto PR Creation",
                "Fork Support",
                "Multi-Model AI",
              ].map((item) => (
                <span
                  key={item}
                  className="rounded-md bg-neutral-100 dark:bg-neutral-800 px-2 py-1 whitespace-nowrap"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-col items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400 ">
            <div className="flex items-center gap-1.5 flex-wrap justify-center">
              <span>Also available as an agent skill</span>
              <span className="hidden sm:inline">·</span>
              <a
                href="https://skills.sh/AbhiVarde/nothify-skill"
                target="_blank"
                rel="noreferrer"
                className="hidden sm:inline underline underline-offset-4 hover:text-neutral-700 dark:hover:text-neutral-300"
              >
                skills.sh
              </a>
            </div>
            <div className="flex items-center gap-1.5">
              <code className="bg-neutral-100 dark:bg-neutral-800 px-2 py-0.5 rounded text-neutral-600 dark:text-neutral-300 text-xs">
                npx skills add AbhiVarde/nothify-skill
              </code>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(
                    "npx skills add AbhiVarde/nothify-skill",
                  );
                  toast.success("Copied");
                }}
                className="p-1 rounded hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors shrink-0"
                title="Copy install command"
              >
                <Copy size={12} />
              </button>
              <a
                href="https://skills.sh/AbhiVarde/nothify-skill"
                target="_blank"
                rel="noreferrer"
                className="sm:hidden underline underline-offset-4 hover:text-neutral-700 dark:hover:text-neutral-300"
              >
                skills.sh
              </a>
            </div>
          </div>

          {user && (
            <div className="flex items-center justify-between gap-3">
              <Breadcrumb>
                <BreadcrumbList className="gap-2">
                  <BreadcrumbItem className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-neutral-200 dark:bg-neutral-800 flex items-center justify-center">
                      <User className="w-4 h-4 text-neutral-600 dark:text-neutral-400" />
                    </div>
                  </BreadcrumbItem>
                  <BreadcrumbItem>
                    <BreadcrumbLink className="text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 cursor-pointer text-sm">
                      {user.name || user.email?.split("@")[0] || "User"}
                    </BreadcrumbLink>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator className="text-neutral-500 dark:text-neutral-600">
                    &gt;
                  </BreadcrumbSeparator>
                  <BreadcrumbItem>
                    <BreadcrumbPage className="text-neutral-900 dark:text-neutral-100 text-sm">
                      Select Repository
                    </BreadcrumbPage>
                  </BreadcrumbItem>
                </BreadcrumbList>
              </Breadcrumb>
              <Button
                onClick={handleLogout}
                variant="ghost"
                size="sm"
                className="text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100"
              >
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          )}

          {user ? (
            <>
              <Select value={selectedRepo} onValueChange={handleRepoSelect}>
                <SelectTrigger className="h-10 bg-neutral-50 dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800">
                  <div className="flex items-center gap-2">
                    <Github className="w-4 h-4 text-neutral-600 dark:text-neutral-400" />
                    <SelectValue placeholder="Select a GitHub repository" />
                  </div>
                </SelectTrigger>
                <SelectContent className="max-h-70">
                  {isRepoLoading && (
                    <div className="px-3 py-2 text-sm text-neutral-500 dark:text-neutral-400">
                      Loading repositories…
                    </div>
                  )}
                  {repos.map((repo) => (
                    <SelectItem key={repo.id} value={repo.full_name}>
                      <div className="flex items-center justify-between w-full">
                        <span>{repo.full_name}</span>
                        {repo.private && (
                          <span className="ml-2 text-xs text-neutral-400 dark:text-neutral-500">
                            Private
                          </span>
                        )}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {monorepoApps && !selectedMonorepoApp && !isProcessing && (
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
              )}

              {showTemplateSelector &&
                selectedRepo &&
                !isProcessing &&
                !selectedTemplate &&
                !loaderType && (
                  <>
                    <div className="flex items-center justify-between">
                      {renderErrorToggle()}
                      {activeNextVersion && latestNextVersion && (
                        <div className="flex items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400">
                          <span>Next.js {activeNextVersion}</span>
                          <span>·</span>
                          {activeNextVersion === latestNextVersion ? (
                            <span className="text-green-600 dark:text-green-400">
                              up to date
                            </span>
                          ) : (
                            <>
                              <span className="text-amber-600 dark:text-amber-400">
                                {latestNextVersion} available
                              </span>
                              <button
                                onClick={() => {
                                  navigator.clipboard.writeText(
                                    "npm install next@latest",
                                  );
                                  toast.success(
                                    "npm install next@latest copied",
                                  );
                                }}
                                className="cursor-pointer p-1 rounded hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
                                title="Copy upgrade command"
                              >
                                <Copy size={12} />
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                    <TemplateSelector
                      onSelect={handleTemplateSelect}
                      selectedTemplate={selectedTemplate}
                      selectedTheme={selectedTheme}
                      onThemeChange={setSelectedTheme}
                      onClose={() => setShowTemplateSelector(false)}
                    />
                  </>
                )}
            </>
          ) : (
            <div className="relative">
              <div className="absolute left-4 top-1/2 z-10 flex -translate-y-1/2 items-center gap-2 text-neutral-400 pointer-events-none">
                <Globe className="w-4 h-4 text-neutral-400 dark:text-neutral-500" />
                <span className="text-base text-neutral-400 dark:text-neutral-500">
                  https://
                </span>
              </div>

              <Input
                ref={inputRef}
                type="text"
                placeholder="github.com/username/repository"
                value={url}
                onChange={handleInputChange}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && canSubmit && !isProcessing)
                    handleSubmit();
                }}
                disabled={isProcessing}
                readOnly={isProcessing}
                className="h-10 pl-24 pr-12 text-base rounded-md border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 shadow-none transition-colors focus:border-neutral-400 dark:focus:border-neutral-600 focus:ring-0 cursor-text"
              />

              <Button
                onClick={handleSubmit}
                type="button"
                size="icon-sm"
                variant={canSubmit ? "default" : "outline"}
                disabled={!canSubmit || isProcessing}
                className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer"
              >
                <CornerDownLeft className="w-4 h-4" />
              </Button>
            </div>
          )}

          {monorepoApps && !selectedMonorepoApp && !user && !isProcessing && (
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
          )}

          {showTemplateSelector &&
            !user &&
            isValid &&
            repoStatus === "public" &&
            !isProcessing &&
            !selectedTemplate &&
            !loaderType && (
              <>
                <div className="flex items-center justify-between">
                  {renderErrorToggle()}
                  {activeNextVersion && latestNextVersion && (
                    <div className="flex items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400">
                      <span>Next.js {activeNextVersion}</span>
                      <span>·</span>
                      {activeNextVersion === latestNextVersion ? (
                        <span className="text-green-600 dark:text-green-400">
                          up to date
                        </span>
                      ) : (
                        <>
                          <span className="text-amber-600 dark:text-amber-400">
                            {latestNextVersion} available
                          </span>
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(
                                "npm install next@latest",
                              );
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
                  )}
                </div>
                <TemplateSelector
                  onSelect={handleTemplateSelect}
                  selectedTemplate={selectedTemplate}
                  selectedTheme={selectedTheme}
                  onThemeChange={setSelectedTheme}
                  onClose={() => setShowTemplateSelector(false)}
                />
              </>
            )}

          {renderLoader()}
          {renderDialogs()}
        </div>
      </div>

      <footer className="mt-8 pb-6">
        <div className="text-center text-sm text-neutral-500 dark:text-neutral-400 space-y-2">
          <p>
            Built with&nbsp;
            <a
              href="https://appwrite.io"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-4 hover:text-neutral-700 dark:hover:text-neutral-300"
            >
              Appwrite
            </a>
            ,&nbsp;
            <a
              href="https://ui.shadcn.com"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-4 hover:text-neutral-700 dark:hover:text-neutral-300"
            >
              shadcn/ui
            </a>
            &nbsp;·&nbsp;AI by&nbsp;
            <a
              href="https://groq.com"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-4 hover:text-neutral-700 dark:hover:text-neutral-300"
            >
              Groq
            </a>
            &nbsp;·&nbsp;powered by&nbsp;
            <a
              href="https://vercel.com/docs/ai"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-4 hover:text-neutral-700 dark:hover:text-neutral-300"
            >
              Vercel AI SDK
            </a>
          </p>
          <p>
            Deployed on&nbsp;
            <a
              href="https://vercel.com"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-4 hover:text-neutral-700 dark:hover:text-neutral-300"
            >
              Vercel
            </a>
            &nbsp;·&nbsp;built and maintained by&nbsp;
            <a
              href="https://x.com/varde_abhi"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-4 hover:text-neutral-700 dark:hover:text-neutral-300"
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
              className="underline underline-offset-4 hover:text-neutral-700 dark:hover:text-neutral-300"
            >
              Sync UI
            </a>
            .
          </p>
        </div>
      </footer>

      <div className="fixed top-4 right-4 z-50 flex items-center gap-2 text-sm text-muted-foreground rounded-full bg-neutral-100/80 dark:bg-white/5 backdrop-blur-sm px-2.5 py-1">
        <a
          href="https://github.com/sponsors/AbhiVarde"
          target="_blank"
          rel="noopener noreferrer"
          className="group flex items-center gap-1 transition-colors hover:text-foreground"
        >
          <Heart className="h-4 w-4" />
          <span className="hidden sm:inline">Sponsor</span>
          <ChevronRight className="h-4 w-4 translate-x-0 transition-transform duration-200 group-hover:translate-x-1" />
        </a>
        <a
          href="https://buymeacoffee.com/abhivarde9h"
          target="_blank"
          rel="noopener noreferrer"
          className="group flex items-center gap-1 transition-colors hover:text-foreground"
        >
          <Coffee className="h-4 w-4" />
          <span className="hidden sm:inline">Coffee</span>
          <ChevronRight className="h-4 w-4 translate-x-0 transition-transform duration-200 group-hover:translate-x-1" />
        </a>
        <button
          onClick={() => router.push("/chat")}
          className="group flex items-center gap-1 transition-colors hover:text-foreground bg-transparent border-0 cursor-pointer"
        >
          <WandSparkles className="h-4 w-4" />
          <span className="hidden sm:inline">Ask AI</span>
          <ChevronRight className="h-4 w-4 translate-x-0 transition-transform duration-200 group-hover:translate-x-1" />
        </button>
        <ThemeToggle />
      </div>
    </div>
  );
}
