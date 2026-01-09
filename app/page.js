"use client";

import { useState, useRef, useEffect } from "react";
import { authService } from "@/lib/auth";
import { CornerDownLeft, Github, LogOut, Globe, User } from "lucide-react";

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
import TemplateSelector from "@/components/template-selector";

export default function Home() {
  const [url, setUrl] = useState("");
  const [isValid, setIsValid] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [repoStatus, setRepoStatus] = useState(null);
  const [user, setUser] = useState(null);
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const inputRef = useRef(null);

  const [repos, setRepos] = useState([]);
  const [selectedRepo, setSelectedRepo] = useState("");
  const [isRepoLoading, setIsRepoLoading] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [selectedTheme, setSelectedTheme] = useState("light");
  const [showTemplateSelector, setShowTemplateSelector] = useState(false);

  const githubRepoRegex = /^https:\/\/github\.com\/([\w-]+)\/([\w.-]+)$/;

  useEffect(() => {
    if (user) fetchRepos();
  }, [user]);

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

  useEffect(() => {
    checkUser();
  }, []);

  const checkUser = async () => {
    setIsCheckingAuth(true);
    try {
      const currentUser = await authService.getCurrentUser();
      if (currentUser) {
        setUser(currentUser);
        await authService.handleOAuthCallback();
      }
    } catch (error) {
      console.error("Error checking user:", error);
    } finally {
      setIsCheckingAuth(false);
    }
  };

  const checkRepoAccess = async (owner, repo) => {
    try {
      const response = await fetch(
        `/api/check-repo?owner=${encodeURIComponent(
          owner
        )}&repo=${encodeURIComponent(repo)}`
      );

      if (response.ok) {
        const data = await response.json();
        return data.status;
      }
      return "error";
    } catch (error) {
      console.error("Error checking repo:", error);
      return "error";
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
    setShowTemplateSelector(false);

    const fullUrl = `https://${val}`;
    const valid = githubRepoRegex.test(fullUrl);
    setIsValid(valid);

    if (valid) {
      const match = fullUrl.match(githubRepoRegex);
      const [, owner, repo] = match;
      const status = await checkRepoAccess(owner, repo);
      setRepoStatus(status);
      if (status === "public") {
        setShowTemplateSelector(true);
      }
    } else {
      setRepoStatus(null);
    }
  };

  const steps = [
    "Analyzing repository...",
    "Fetching repository structure...",
    "Detecting framework...",
    "Reading package.json...",
    "Scanning components...",
    "Identifying routes...",
    "Preparing 404 page...",
    "Generating code...",
    "404 page ready",
  ];

  const handleTemplateSelect = (templateId, theme = "light") => {
    setSelectedTemplate(templateId);
    setSelectedTheme(theme);
    setShowTemplateSelector(false);
    if (inputRef.current) inputRef.current.setAttribute("readonly", "readonly");
    setIsProcessing(true);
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
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const handleLoadingComplete = () => {
    setIsProcessing(false);
    setSelectedTemplate(null);
    setSelectedTheme("light");
    if (inputRef.current) inputRef.current.removeAttribute("readonly");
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
            <Select
              value={selectedRepo}
              onValueChange={(value) => {
                setSelectedRepo(value);
                setIsValid(true);
                setRepoStatus("public");
                setSelectedTemplate(null);
                setSelectedTheme("light");
                setShowTemplateSelector(true);
              }}
            >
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

        {isProcessing && (
          <AILinearLoader
            steps={steps}
            active={isProcessing}
            onDone={handleLoadingComplete}
          />
        )}
      </div>
    </div>
  );
}
