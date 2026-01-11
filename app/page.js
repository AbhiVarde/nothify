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
  const [showOverwriteConfirm, setShowOverwriteConfirm] = useState(false);
  const [pendingDetection, setPendingDetection] = useState(null);
  const [generatedCode, setGeneratedCode] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showPRConfirm, setShowPRConfirm] = useState(false);
  const [isCreatingPR, setIsCreatingPR] = useState(false);
  const [prResult, setPrResult] = useState(null);
  const [prSteps, setPrSteps] = useState([]);
  const [showPRSteps, setShowPRSteps] = useState(false);

  const githubRepoRegex = /^https:\/\/github\.com\/([\w-]+)\/([\w.-]+)$/;

  useEffect(() => {
    checkUser();
  }, []);

  useEffect(() => {
    if (user) fetchRepos();
  }, [user]);

  const checkUser = async () => {
    try {
      const currentUser = await authService.getCurrentUser();
      if (currentUser) {
        setUser(currentUser);
        await authService.handleOAuthCallback();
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
        headers: {
          Authorization: `Bearer ${token}`,
        },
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
      return;
    }

    const match = fullUrl.match(githubRepoRegex);
    const [, owner, repo] = match;

    try {
      const token = user ? await authService.getGitHubToken() : null;
      const headers = {};
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const response = await fetch(
        `/api/github/tree?owner=${encodeURIComponent(
          owner
        )}&repo=${encodeURIComponent(repo)}`,
        { headers }
      );

      if (!response.ok) {
        if (response.status === 404) {
          setRepoStatus("not_found");
        } else {
          setRepoStatus("error");
        }
        setRepoData(null);
        setShowTemplateSelector(false);
        return;
      }

      const data = await response.json();
      setRepoStatus(data.status);
      setRepoData(data);

      if (data.status === "public" || (data.status === "private" && user)) {
        setShowTemplateSelector(true);
      } else {
        setShowTemplateSelector(false);
      }
    } catch (error) {
      console.error("Error validating repo:", error);
      setRepoStatus("error");
      setRepoData(null);
      setShowTemplateSelector(false);
    }
  };

  const handleInputChange = async (e) => {
    let val = e.target.value;

    if (val.startsWith("https://")) {
      val = val.substring(8);
    }

    setUrl(val);
    setSelectedTemplate(null);
    setSelectedTheme("light");
    setShowOverwriteConfirm(false);
    setPendingDetection(null);
    setGeneratedCode(null);
    setShowPRConfirm(false);
    setPrResult(null);

    await validateAndCheckRepo(val);
  };

  const handleRepoSelect = async (repoFullName) => {
    setSelectedRepo(repoFullName);
    setIsValid(true);
    setSelectedTemplate(null);
    setSelectedTheme("light");
    setShowOverwriteConfirm(false);
    setPendingDetection(null);
    setGeneratedCode(null);
    setShowPRConfirm(false);
    setPrResult(null);

    try {
      const [owner, repo] = repoFullName.split("/");
      const token = await authService.getGitHubToken();

      const response = await fetch(
        `/api/github/tree?owner=${encodeURIComponent(
          owner
        )}&repo=${encodeURIComponent(repo)}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to fetch repository");
      }

      const data = await response.json();
      setRepoStatus(data.status);
      setRepoData(data);
      setShowTemplateSelector(true);
    } catch (error) {
      console.error("Error fetching repo:", error);
      setRepoStatus("error");
      setRepoData(null);
      setShowTemplateSelector(false);
    }
  };

  const generateDetectionSteps = (
    detector,
    skipGeneration = false,
    continueFromPause = false
  ) => {
    const steps = [];

    if (continueFromPause) {
      steps.push("Proceeding with overwrite...");
      steps.push("Preparing component structure...");
      steps.push("Generating 404 page code...");
      steps.push("✓ 404 page ready for deployment");
      return steps;
    }

    steps.push("Analyzing repository structure...");

    if (!detector.isNextJs()) {
      steps.push("✗ Next.js not found");
      steps.push("⚠ This repository is not a Next.js project");
      return steps;
    }

    steps.push("✓ Next.js framework detected");

    steps.push("Identifying router type...");
    const router = detector.detectRouter();
    if (!router) {
      steps.push("✗ No router found");
      steps.push("⚠ Unable to detect Next.js router configuration");
      return steps;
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
      if (!skipGeneration) {
        steps.push("⚠ Existing 404 page found - awaiting confirmation");
        return steps;
      }
      steps.push("Proceeding with overwrite...");
    } else {
      steps.push("✓ No existing 404 page");
    }

    steps.push("Preparing component structure...");
    steps.push("Generating 404 page code...");
    steps.push("✓ 404 page ready for deployment");

    return steps;
  };

  const generateCode = async (detectionResult) => {
    if (!selectedTemplate) return;

    setIsGenerating(true);

    try {
      const template = templates.find((t) => t.id === selectedTemplate);
      if (!template) {
        throw new Error("Template not found");
      }

      const TemplateComponent = template.component;
      const templateCodeString = TemplateComponent.toString();

      const response = await fetch("/api/generate-404", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          template: selectedTemplate,
          theme: selectedTheme,
          detection: detectionResult,
          templateCode: templateCodeString,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to generate code");
      }

      const data = await response.json();
      setGeneratedCode(data);
      setShowPRConfirm(true);
    } catch (error) {
      console.error("Error generating code:", error);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleTemplateSelect = (templateId, theme = "light") => {
    setSelectedTemplate(templateId);
    setSelectedTheme(theme);
    setShowTemplateSelector(false);
    if (inputRef.current) inputRef.current.setAttribute("readonly", "readonly");
    setIsProcessing(true);
  };

  const handleLoadingComplete = async () => {
    if (!repoData) return;

    const detector = new RepoDetector(repoData.tree, repoData.packageJson);
    const detectionResult = detector.detect();

    if (detectionResult.error) {
      setIsProcessing(false);
      if (inputRef.current) inputRef.current.removeAttribute("readonly");
      return;
    }

    if (detectionResult.has404 && !pendingDetection) {
      setPendingDetection(detectionResult);
      setShowOverwriteConfirm(true);
      setIsProcessing(false);
      if (inputRef.current) inputRef.current.removeAttribute("readonly");
    } else {
      await generateCode(detectionResult);
      setIsProcessing(false);
      if (inputRef.current) inputRef.current.removeAttribute("readonly");
      setPendingDetection(null);
    }
  };

  const handleOverwriteConfirm = async () => {
    setShowOverwriteConfirm(false);
    setIsProcessing(true);

    if (pendingDetection) {
      await generateCode(pendingDetection);
    }
  };

  const handleOverwriteCancel = () => {
    setShowOverwriteConfirm(false);
    setPendingDetection(null);
    setSelectedTemplate(null);
    setSelectedTheme("light");
  };

  const handleCreatePR = async () => {
    if (!generatedCode) return;

    setShowPRConfirm(false);
    setShowPRSteps(true);

    const steps = [
      "Preparing Pull Request...",
      "Creating new branch...",
      "Committing changes...",
      "Uploading file to repository...",
      "Opening Pull Request...",
      "✓ Pull Request created successfully",
    ];

    setPrSteps(steps);
    setIsCreatingPR(true);

    try {
      const repoFullName = selectedRepo || url.replace("github.com/", "");
      const [owner, repo] = repoFullName.split("/");
      const token = await authService.getGitHubToken();

      const template = templates.find((t) => t.id === selectedTemplate);

      const response = await fetch("/api/github/create-pr", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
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
    } catch (error) {
      console.error("Error creating PR:", error);
      setPrResult({ error: error.message });
    } finally {
      setIsCreatingPR(false);
      setShowPRSteps(false);
    }
  };

  const handleCancelPR = () => {
    setShowPRConfirm(false);
    setGeneratedCode(null);
  };

  const handleSubmit = () => {
    if (!isValid || isProcessing) return;

    if (repoStatus === "private" && !user) {
      return;
    }

    if (!selectedTemplate) {
      setShowTemplateSelector(true);
      return;
    }

    if (inputRef.current) inputRef.current.setAttribute("readonly", "readonly");
    setIsProcessing(true);
  };

  const handleConnectGitHub = async () => {
    try {
      setIsAuthLoading(true);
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
      setShowOverwriteConfirm(false);
      setPendingDetection(null);
      setGeneratedCode(null);
      setShowPRConfirm(false);
      setPrResult(null);
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const showPrivateMessage =
    isValid && repoStatus === "private" && !user && !isProcessing;
  const canSubmit =
    isValid && (repoStatus === "public" || (repoStatus === "private" && user));

  return (
    <div className="min-h-screen flex items-center justify-center bg-neutral-50 px-4">
      <div className="w-full max-w-160 space-y-4">
        {user && (
          <div className="flex items-center justify-between gap-3">
            <Breadcrumb>
              <BreadcrumbList className="gap-2">
                <BreadcrumbItem className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-neutral-200 flex items-center justify-center">
                    <User className="w-4 h-4 text-neutral-600" />
                  </div>
                </BreadcrumbItem>
                <BreadcrumbItem>
                  <BreadcrumbLink className="text-neutral-500 hover:text-neutral-900 cursor-pointer text-sm">
                    {user.name || user.email?.split("@")[0] || "User"}
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="text-neutral-500">
                  &gt;
                </BreadcrumbSeparator>
                <BreadcrumbItem>
                  <BreadcrumbPage className="text-neutral-900 text-sm">
                    Select Repository
                  </BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
            <Button
              onClick={handleLogout}
              variant="ghost"
              size="sm"
              className="text-neutral-600 hover:text-neutral-900"
            >
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        )}

        {user ? (
          <>
            <Select value={selectedRepo} onValueChange={handleRepoSelect}>
              <SelectTrigger className="h-10">
                <div className="flex items-center gap-2">
                  <Github className="w-4 h-4 text-neutral-600" />
                  <SelectValue placeholder="Select a GitHub repository" />
                </div>
              </SelectTrigger>

              <SelectContent className="max-h-70">
                {isRepoLoading && (
                  <div className="px-3 py-2 text-sm text-neutral-500">
                    Loading repositories…
                  </div>
                )}

                {repos.map((repo) => (
                  <SelectItem key={repo.id} value={repo.full_name}>
                    <div className="flex items-center justify-between w-full">
                      <span>{repo.full_name}</span>
                      {repo.private && (
                        <span className="ml-2 text-xs text-neutral-400">
                          Private
                        </span>
                      )}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {showTemplateSelector && selectedRepo && (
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
            <div className="absolute left-4 top-1/2 -translate-y-1/2 flex items-center gap-2 text-neutral-400 pointer-events-none z-10">
              <Globe className="w-4 h-4" />
              <span className="text-base">https://</span>
            </div>

            <Input
              ref={inputRef}
              type="text"
              placeholder="github.com/username/repository"
              value={url}
              onChange={handleInputChange}
              onKeyDown={(e) => {
                if (e.key === "Enter" && canSubmit && !isProcessing) {
                  handleSubmit();
                }
              }}
              className="
              h-10 pl-24 pr-12 text-base rounded-lg
              border border-neutral-300
              placeholder:text-neutral-400
              focus:border-neutral-500
              focus:ring-0
              shadow-none
              transition-colors
            "
              disabled={isProcessing}
              readOnly={isProcessing}
            />

            <Button
              onClick={handleSubmit}
              type="button"
              size="icon-sm"
              variant={canSubmit ? "default" : "outline"}
              disabled={!canSubmit || isProcessing}
              className="absolute right-2 top-1/2 -translate-y-1/2"
            >
              <CornerDownLeft className="w-4 h-4" />
            </Button>
          </div>
        )}

        {showTemplateSelector &&
          !user &&
          isValid &&
          repoStatus === "public" && (
            <TemplateSelector
              onSelect={handleTemplateSelect}
              selectedTemplate={selectedTemplate}
              selectedTheme={selectedTheme}
              onThemeChange={setSelectedTheme}
              onClose={() => setShowTemplateSelector(false)}
            />
          )}

        {showPrivateMessage && (
          <div className="w-full rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-3 flex items-center justify-between gap-4 animate-fade-in-up">
            <p className="text-sm text-neutral-600">
              This repository is private. Connect GitHub to continue.
            </p>

            <Button
              onClick={handleConnectGitHub}
              variant="outline"
              size="sm"
              disabled={isAuthLoading}
              className="flex items-center gap-2 shrink-0 font-normal"
            >
              <Github className="h-4 w-4" />
              {isAuthLoading ? "Connecting..." : "Connect GitHub"}
            </Button>
          </div>
        )}

        {isProcessing && repoData && (
          <AILinearLoader
            steps={generateDetectionSteps(
              new RepoDetector(repoData.tree, repoData.packageJson),
              !!pendingDetection,
              !!pendingDetection
            )}
            active={isProcessing}
            onDone={handleLoadingComplete}
          />
        )}

        <AlertDialog
          open={showOverwriteConfirm}
          onOpenChange={setShowOverwriteConfirm}
        >
          <AlertDialogContent className="border-neutral-200">
            <AlertDialogHeader>
              <AlertDialogTitle className="text-neutral-900">
                Existing 404 Page Detected
              </AlertDialogTitle>
              <AlertDialogDescription className="text-neutral-600">
                Found existing file:{" "}
                <code className="text-xs bg-neutral-100 px-1.5 py-0.5 rounded font-mono text-neutral-900">
                  {pendingDetection?.existing404Path}
                </code>
                <br />
                <br />
                Do you want to replace it with the new template?
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel
                onClick={handleOverwriteCancel}
                className="border-neutral-300 text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900 focus-visible:ring-0 focus-visible:ring-offset-0"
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

        <AlertDialog open={showPRConfirm} onOpenChange={setShowPRConfirm}>
          <AlertDialogContent className="border-neutral-200 max-w-2xl">
            <AlertDialogHeader>
              <AlertDialogTitle className="text-neutral-900">
                404 Page Generated Successfully
              </AlertDialogTitle>
            </AlertDialogHeader>
            <div className="px-6 py-4">
              <div className="space-y-3">
                <p className="text-sm text-neutral-600">
                  Generated custom 404 page for:{" "}
                  <code className="text-xs bg-neutral-100 px-1.5 py-0.5 rounded font-mono text-neutral-900">
                    {generatedCode?.targetFile}
                  </code>
                </p>
                <p className="text-sm text-neutral-600">
                  Configuration:{" "}
                  {generatedCode?.detection?.language === "ts"
                    ? "TypeScript"
                    : "JavaScript"}{" "}
                  · {generatedCode?.detection?.cssFramework} ·{" "}
                  {generatedCode?.detection?.router === "app"
                    ? "App Router"
                    : "Pages Router"}
                </p>
                {!user && (
                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                    <p className="text-sm text-amber-900 font-medium">
                      GitHub authentication required
                    </p>
                    <p className="text-sm text-amber-700 mt-1">
                      You need to connect your GitHub account to create Pull
                      Requests.
                    </p>
                  </div>
                )}
                <p className="text-sm font-medium text-neutral-900">
                  Ready to create a Pull Request?
                </p>
              </div>
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel
                onClick={handleCancelPR}
                className="border-neutral-300 text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900 focus-visible:ring-0 focus-visible:ring-offset-0"
              >
                Cancel
              </AlertDialogCancel>
              {user ? (
                <AlertDialogAction
                  onClick={handleCreatePR}
                  disabled={isCreatingPR}
                  className="bg-neutral-900 text-white hover:bg-neutral-800 focus-visible:ring-0 focus-visible:ring-offset-0"
                >
                  {isCreatingPR ? "Creating PR..." : "Open Pull Request"}
                </AlertDialogAction>
              ) : (
                <AlertDialogAction
                  onClick={handleConnectGitHub}
                  disabled={isAuthLoading}
                  className="bg-neutral-900 text-white hover:bg-neutral-800 focus-visible:ring-0 focus-visible:ring-offset-0"
                >
                  {isAuthLoading ? "Connecting..." : "Connect GitHub"}
                </AlertDialogAction>
              )}
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {prResult && (
          <div
            className={`w-full rounded-lg border px-4 py-3 animate-fade-in-up ${
              prResult.error
                ? "border-red-200 bg-red-50"
                : "border-green-200 bg-green-50"
            }`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                  prResult.error ? "bg-red-500" : "bg-green-500"
                }`}
              ></div>
              <div className="flex-1 space-y-2">
                <p
                  className={`text-sm font-medium ${
                    prResult.error ? "text-red-900" : "text-green-900"
                  }`}
                >
                  {prResult.error
                    ? "Failed to Create PR"
                    : "Pull Request Created!"}
                </p>
                {prResult.error ? (
                  <p className="text-sm text-red-700">{prResult.error}</p>
                ) : (
                  <div className="space-y-2">
                    <p className="text-sm text-green-700">
                      PR #{prResult.pr_number} has been created successfully.
                    </p>
                    <a
                      href={prResult.pr_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-sm font-medium text-green-800 hover:text-green-900 underline"
                    >
                      View Pull Request
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {showPRSteps && (
          <AILinearLoader
            steps={prSteps}
            active={showPRSteps}
            onDone={() => {}}
          />
        )}
      </div>
    </div>
  );
}
