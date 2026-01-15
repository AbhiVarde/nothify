"use client";

import { useState, useRef, useEffect } from "react";
import { authService } from "@/lib/auth";
import {
  CornerDownLeft,
  Github,
  LogOut,
  Globe,
  User,
  ExternalLink,
  Download,
} from "lucide-react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import AILinearLoader from "@/components/ui/ai-linear-loader";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import TemplateSelector from "@/components/template-selector";
import { RepoDetector } from "@/lib/repo-detector";
import { templates } from "@/templates/404";
import Image from "next/image";
import { ThemeToggle } from "@/components/theme-toggle";

export default function Home() {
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
  const [selectedTheme, setSelectedTheme] = useState("light");
  const [showTemplateSelector, setShowTemplateSelector] = useState(false);

  const [repoData, setRepoData] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [generatedCode, setGeneratedCode] = useState(null);
  const [prResult, setPrResult] = useState(null);

  const [activeDialog, setActiveDialog] = useState(null);
  const [detectionResult, setDetectionResult] = useState(null);
  const [loaderType, setLoaderType] = useState(null);

  const githubRepoRegex = /^https:\/\/github\.com\/([\w-]+)\/([\w.-]+)$/;

  useEffect(() => {
    checkUser();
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

  const checkUser = async () => {
    try {
      const currentUser = await authService.getCurrentUser();
      if (currentUser) {
        setUser(currentUser);
        await authService.handleOAuthCallback();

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

            const repoFullName = state.url.replace("github.com/", "");
            sessionStorage.setItem("nothify_auto_select_repo", repoFullName);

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
      if (!token) return;

      const res = await fetch("/api/github/repos", {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await res.json();
      setRepos(data);
    } catch (error) {
      console.error("Repo fetch error:", error);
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
        `/api/github/tree?owner=${encodeURIComponent(
          owner
        )}&repo=${encodeURIComponent(repo)}`,
        { headers }
      );

      if (!response.ok) {
        setRepoStatus(response.status === 404 ? "not_found" : "error");
        setRepoData(null);
        setShowTemplateSelector(false);
        setActiveDialog(null);
        return;
      }

      const data = await response.json();
      setRepoStatus(data.status);
      setRepoData(data);

      const detector = new RepoDetector(data.tree, data.packageJson);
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
          data.status === "public" || (data.status === "private" && user)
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

    setUrl(val);
    setSelectedTemplate(null);
    setSelectedTheme("light");
    setActiveDialog(null);
    setGeneratedCode(null);
    setPrResult(null);
    setDetectionResult(null);

    await validateAndCheckRepo(val);
  };

  const handleRepoSelect = async (repoFullName) => {
    setSelectedRepo(repoFullName);
    setIsValid(true);
    setSelectedTemplate(null);
    setSelectedTheme("light");
    setActiveDialog(null);
    setGeneratedCode(null);
    setPrResult(null);
    setDetectionResult(null);

    try {
      const [owner, repo] = repoFullName.split("/");
      const token = await authService.getGitHubToken();

      const response = await fetch(
        `/api/github/tree?owner=${encodeURIComponent(
          owner
        )}&repo=${encodeURIComponent(repo)}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (!response.ok) throw new Error("Failed to fetch repository");

      const data = await response.json();
      setRepoStatus(data.status);
      setRepoData(data);

      const detector = new RepoDetector(data.tree, data.packageJson);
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
      router === "app" ? "✓ App Router detected" : "✓ Pages Router detected"
    );
    steps.push("Checking language configuration...");

    const lang = detector.detectLanguage();
    steps.push(
      lang === "ts" ? "✓ TypeScript detected" : "✓ JavaScript detected"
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
      if (!template) {
        console.error("Template not found:", selectedTemplate);
        throw new Error("Template not found");
      }

      const response = await fetch("/api/generate-404", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          template: selectedTemplate,
          theme: selectedTheme,
          detection: detection,
          templateCode: template.component.toString(),
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("API error:", errorText);
        throw new Error("Failed to generate code");
      }

      const data = await response.json();

      setGeneratedCode(data);
      setIsProcessing(false);
      if (inputRef.current) inputRef.current.removeAttribute("readonly");

      setActiveDialog("pr_confirm");
    } catch (error) {
      console.error("Error generating code:", error);
      setIsProcessing(false);
      if (inputRef.current) inputRef.current.removeAttribute("readonly");
    }
  };

  const handleTemplateSelect = (templateId, theme = "light") => {
    setSelectedTemplate(templateId);
    setSelectedTheme(theme);
    setShowTemplateSelector(false);
    setIsProcessing(true);
    setLoaderType("initial_detection");
    if (inputRef.current) inputRef.current.setAttribute("readonly", "readonly");
  };

  const handleInitialDetectionComplete = () => {
    if (!repoData) return;

    const detector = new RepoDetector(repoData.tree, repoData.packageJson);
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

        if (!forkResponse.ok) {
          throw new Error("Failed to fork repository");
        }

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
    } catch (error) {
      console.error("Error creating PR:", error);
      setPrResult({ error: error.message });
      setLoaderType(null);
      setActiveDialog("pr_error");
      setIsProcessing(false);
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
          JSON.stringify(currentState)
        );
      }

      await authService.loginWithGitHub();
    } catch (error) {
      console.error("GitHub auth error:", error);
      setIsAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await authService.logout();
      setUser(null);
      setRepos([]);
      setSelectedRepo("");
      setRepoData(null);
      setActiveDialog(null);
      setDetectionResult(null);
      setGeneratedCode(null);
      setPrResult(null);
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const handleCancelDialog = (dialogType) => {
    setActiveDialog(null);

    if (dialogType === "overwrite_confirm") {
      setDetectionResult(null);
      setSelectedTemplate(null);
      setSelectedTheme("light");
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
      setSelectedTheme("light");
    }
  };

  const needsForkRequired = () => {
    if (!user) return false;

    const needsForkFlag = sessionStorage.getItem("nothify_needs_fork");
    if (needsForkFlag) return true;

    if (selectedRepo) {
      const [owner] = selectedRepo.split("/");
      return owner.toLowerCase() !== user.login?.toLowerCase();
    }

    if (url) {
      const match = url.match(/github\.com\/([^/]+)/);
      if (match) {
        const originalOwner = match[1];
        return originalOwner.toLowerCase() !== user.login?.toLowerCase();
      }
    }

    return false;
  };

  const renderDialogs = () => {
    if (loaderType) return null;

    switch (activeDialog) {
      case "overwrite_confirm":
        return (
          <AlertDialog open={true}>
            <AlertDialogContent className="border-neutral-200 dark:border-neutral-800">
              <AlertDialogHeader>
                <AlertDialogTitle className="text-neutral-900 dark:text-neutral-100">
                  Existing 404 Page Detected
                </AlertDialogTitle>
                <AlertDialogDescription className="text-neutral-600 dark:text-neutral-400">
                  Found existing file:{" "}
                  <code className="text-xs bg-neutral-100 dark:bg-neutral-800 px-1.5 py-0.5 rounded font-mono text-neutral-900 dark:text-neutral-100">
                    {detectionResult?.existing404Path}
                  </code>
                  <br />
                  <br />
                  Do you want to replace it with the new template?
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel
                  onClick={() => handleCancelDialog("overwrite_confirm")}
                  className="border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-neutral-100 focus-visible:ring-0 focus-visible:ring-offset-0"
                >
                  Cancel
                </AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleOverwriteConfirm}
                  className="bg-neutral-900 text-white hover:bg-neutral-800 focus-visible:ring-0 focus-visible:ring-offset-0"
                >
                  Yes, Replace
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        );

      case "pr_confirm":
        return (
          <AlertDialog
            open={true}
            onOpenChange={() => handleCancelDialog("pr_confirm")}
          >
            <AlertDialogContent className="border-neutral-200 dark:border-neutral-800 max-w-2xl">
              <AlertDialogHeader>
                <AlertDialogTitle className="text-neutral-900 dark:text-neutral-100">
                  404 Page Generated Successfully
                </AlertDialogTitle>
              </AlertDialogHeader>
              <div className="px-6 py-4">
                <div className="space-y-3">
                  <p className="text-sm text-neutral-600 dark:text-neutral-400">
                    Generated custom 404 page for:{" "}
                    <code className="text-xs bg-neutral-100 dark:bg-neutral-800 px-1.5 py-0.5 rounded font-mono text-neutral-900 dark:text-neutral-100">
                      {generatedCode?.targetFile}
                    </code>
                  </p>
                  <p className="text-sm text-neutral-600 dark:text-neutral-400">
                    Configuration:{" "}
                    {generatedCode?.detection?.language === "ts"
                      ? "TypeScript"
                      : "JavaScript"}{" "}
                    · {generatedCode?.detection?.cssFramework} ·{" "}
                    {generatedCode?.detection?.router === "app"
                      ? "App Router"
                      : "Pages Router"}
                  </p>

                  {user && needsForkRequired() && (
                    <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
                      <p className="text-sm text-blue-900 dark:text-blue-100 font-medium">
                        Fork Required
                      </p>
                      <p className="text-sm text-blue-700 dark:text-blue-300 mt-1">
                        This repository is not owned by you. We'll fork it to
                        your account and create a PR from your fork.
                      </p>
                    </div>
                  )}

                  {!user && (
                    <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
                      <p className="text-sm text-blue-900 dark:text-blue-100 font-medium">
                        Quick tip
                      </p>
                      <p className="text-sm text-blue-700 dark:text-blue-300 mt-1">
                        Download the code to add it manually, or connect GitHub
                        for automatic Pull Request creation.
                      </p>
                    </div>
                  )}

                  <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100 mt-4">
                    Choose how to add this page:
                  </p>
                </div>
              </div>
              <AlertDialogFooter className="flex-col sm:flex-row gap-2">
                <AlertDialogCancel
                  onClick={() => {
                    setActiveDialog(null);
                    setGeneratedCode(null);
                    setSelectedTemplate(null);
                    setSelectedTheme("light");
                    setShowTemplateSelector(true);
                    setIsProcessing(false);
                    sessionStorage.removeItem("nothify_needs_fork");
                  }}
                  className="border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-neutral-100 focus-visible:ring-0 focus-visible:ring-offset-0 sm:order-1"
                >
                  Cancel
                </AlertDialogCancel>
                <Button
                  onClick={handleDownloadCode}
                  variant="outline"
                  className="border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-neutral-100 focus-visible:ring-0 focus-visible:ring-offset-0 sm:order-2"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Download Code
                </Button>
                {user ? (
                  <AlertDialogAction
                    onClick={handleCreatePR}
                    className="inline-flex items-center gap-1.5 bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 hover:bg-neutral-800 dark:hover:bg-neutral-200 focus-visible:ring-0 focus-visible:ring-offset-0 sm:order-3"
                  >
                    <Github className="w-4 h-4" />
                    <span>
                      {needsForkRequired()
                        ? "Fork & Create PR"
                        : "Create Pull Request"}
                    </span>
                  </AlertDialogAction>
                ) : (
                  <AlertDialogAction
                    onClick={handleConnectGitHub}
                    disabled={isAuthLoading}
                    className="inline-flex items-center gap-1.5 bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 hover:bg-neutral-800 dark:hover:bg-neutral-200 focus-visible:ring-0 focus-visible:ring-offset-0 sm:order-3"
                  >
                    <Github className="w-4 h-4" />
                    <span>
                      {isAuthLoading ? "Connecting..." : "Connect GitHub"}
                    </span>
                  </AlertDialogAction>
                )}
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        );

      case "private_auth":
        return (
          <AlertDialog
            open={true}
            onOpenChange={() => handleCancelDialog("private_auth")}
          >
            <AlertDialogContent className="border-neutral-200 dark:border-neutral-800">
              <AlertDialogHeader>
                <AlertDialogTitle className="text-neutral-900 dark:text-neutral-100">
                  Private Repository Access
                </AlertDialogTitle>
                <AlertDialogDescription className="text-neutral-600 dark:text-neutral-400">
                  This repository is private. Connect your GitHub account to
                  continue.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel
                  onClick={() => handleCancelDialog("private_auth")}
                  className="border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-neutral-100 focus-visible:ring-0 focus-visible:ring-offset-0"
                >
                  Cancel
                </AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleConnectGitHub}
                  disabled={isAuthLoading}
                  className="inline-flex items-center gap-1.5 bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 hover:bg-neutral-800 dark:hover:bg-neutral-200 focus-visible:ring-0 focus-visible:ring-offset-0"
                >
                  <Github className="h-4 w-4" />
                  <span>
                    {isAuthLoading ? "Connecting..." : "Connect GitHub"}
                  </span>
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        );

      case "not_nextjs":
        const getErrorMessage = () => {
          if (!detectionResult) {
            return "This repository doesn't appear to be a Next.js project. Nothify currently only supports Next.js applications.";
          }

          if (detectionResult.isNextJs && !detectionResult.router) {
            return "Unable to detect the Next.js router configuration (App Router or Pages Router). Please ensure your repository has either an 'app' or 'pages' directory with proper Next.js structure.";
          }

          if (!detectionResult.isNextJs) {
            return "This repository doesn't appear to be a Next.js project. Nothify currently only supports Next.js applications.";
          }

          return "Unable to process this repository. Please ensure it's a valid Next.js project with proper structure.";
        };

        return (
          <AlertDialog
            open={true}
            onOpenChange={() => handleCancelDialog("not_nextjs")}
          >
            <AlertDialogContent className="border-neutral-200 dark:border-neutral-800">
              <AlertDialogHeader>
                <AlertDialogTitle className="text-neutral-900 dark:text-neutral-100">
                  {detectionResult?.isNextJs && !detectionResult?.router
                    ? "Router Configuration Not Found"
                    : "Not a Next.js Repository"}
                </AlertDialogTitle>
                <AlertDialogDescription className="text-neutral-600 dark:text-neutral-400">
                  {getErrorMessage()}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogAction
                  onClick={() => handleCancelDialog("not_nextjs")}
                  className="bg-neutral-900 text-white hover:bg-neutral-800 focus-visible:ring-0 focus-visible:ring-offset-0"
                >
                  OK
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        );

      case "pr_success":
        return prResult && !prResult.error ? (
          <AlertDialog open={true} onOpenChange={() => setActiveDialog(null)}>
            <AlertDialogContent className="border-neutral-200 dark:border-neutral-800">
              <AlertDialogHeader>
                <AlertDialogTitle className="text-neutral-900 dark:text-neutral-100">
                  Pull Request Created!
                </AlertDialogTitle>
                <AlertDialogDescription className="text-neutral-600 dark:text-neutral-400">
                  PR #{prResult.pr_number} has been created successfully.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel
                  onClick={() => setActiveDialog(null)}
                  className="border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-neutral-100 focus-visible:ring-0 focus-visible:ring-offset-0"
                >
                  Close
                </AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => window.open(prResult.pr_url, "_blank")}
                  className="bg-neutral-900 text-white hover:bg-neutral-800 focus-visible:ring-0 focus-visible:ring-offset-0"
                >
                  <ExternalLink className="w-4 h-4 mr-2" />
                  View Pull Request
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        ) : null;

      case "pr_error":
        return prResult?.error ? (
          <AlertDialog open={true} onOpenChange={() => setActiveDialog(null)}>
            <AlertDialogContent className="border-neutral-200 dark:border-neutral-800">
              <AlertDialogHeader>
                <AlertDialogTitle className="text-neutral-900 dark:text-neutral-100">
                  Failed to Create PR
                </AlertDialogTitle>
                <AlertDialogDescription className="text-neutral-600 dark:text-neutral-400">
                  {prResult.error}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogAction
                  onClick={() => setActiveDialog(null)}
                  className="bg-neutral-900 text-white hover:bg-neutral-800 focus-visible:ring-0 focus-visible:ring-offset-0"
                >
                  OK
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        ) : null;

      default:
        return null;
    }
  };

  const renderLoader = () => {
    if (!repoData) return null;

    const detector = new RepoDetector(repoData.tree, repoData.packageJson);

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
                    "Committing changes...",
                    "Uploading file to repository...",
                    "Opening Pull Request...",
                    "✓ Pull Request created successfully",
                  ]
                : [
                    "Preparing Pull Request...",
                    "Creating new branch...",
                    "Committing changes...",
                    "Uploading file to repository...",
                    "Opening Pull Request...",
                    "✓ Pull Request created successfully",
                  ]
            }
            active={true}
            onDone={() => {}}
          />
        );

      default:
        return null;
    }
  };

  const canSubmit =
    isValid &&
    selectedTemplate &&
    (repoStatus === "public" || (repoStatus === "private" && user));

  return (
    <div className="min-h-screen flex flex-col bg-neutral-50 dark:bg-neutral-950 px-4">
      <div className="flex-1 flex items-center justify-center">
        <div className="w-full max-w-170 space-y-4">
          <div className="mt-6 text-center space-y-3 mb-8">
            <div className="flex items-center justify-center gap-2">
              <Image
                src="/favicon.ico"
                alt="Nothify logo"
                width={32}
                height={32}
                priority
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
                "App & Pages Router",
                "TypeScript & JavaScript",
                "Tailwind · MUI · CSS",
                "Auto PR Creation",
                "Fork Support",
                "Public & Private Repos",
                "Smart Overwrite",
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
                    <Github className="w-4 h-4 text-neutral-600 dark:text-neutral-400" />{" "}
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
              {showTemplateSelector &&
                selectedRepo &&
                !isProcessing &&
                !selectedTemplate &&
                !loaderType && (
                  <TemplateSelector
                    onSelect={handleTemplateSelect}
                    selectedTemplate={selectedTemplate}
                    selectedTheme={selectedTheme}
                    onThemeChange={setSelectedTheme}
                    onClose={() => setShowTemplateSelector(false)}
                  />
                )}
            </>
          ) : (
            <div className="relative">
              <div className="absolute left-4 top-1/2 z-10 flex -translate-y-1/2 items-center gap-2 text-neutral-400 pointer-events-none">
                <Globe className="w-4 h-4 text-neutral-400 dark:text-neutral-500" />{" "}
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

          {showTemplateSelector &&
            !user &&
            isValid &&
            repoStatus === "public" &&
            !isProcessing &&
            !selectedTemplate &&
            !loaderType && (
              <TemplateSelector
                onSelect={handleTemplateSelect}
                selectedTemplate={selectedTemplate}
                selectedTheme={selectedTheme}
                onThemeChange={setSelectedTheme}
                onClose={() => setShowTemplateSelector(false)}
              />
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
              href="https://abhivarde.in"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-4 hover:text-neutral-700 dark:hover:text-neutral-300"
            >
              abhivarde.in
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

      <div className="fixed top-4 right-4 z-50">
        <ThemeToggle />
      </div>
    </div>
  );
}
