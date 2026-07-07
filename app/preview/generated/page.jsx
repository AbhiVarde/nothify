"use client";

import { useEffect, useRef, useState } from "react";
import { X, RefreshCw, Code2 } from "lucide-react";
import hljs from "highlight.js";
import "highlight.js/styles/atom-one-dark.css";
import { Button } from "@/components/ui/button";
import AITextLoading from "@/components/ai-text-loading";

const TAB_LABELS = {
  notFound: "404",
  error: "Error",
  loading: "Loading",
};

function stopSandbox(sandboxId) {
  if (!sandboxId) return;
  navigator.sendBeacon(
    "/api/sandbox/stop",
    new Blob([JSON.stringify({ sandboxId })], { type: "application/json" }),
  );
}

export default function PreviewGeneratedPage() {
  const hasInitialized = useRef(false);
  const [requestData, setRequestData] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [previewPaths, setPreviewPaths] = useState({});
  const [sandboxId, setSandboxId] = useState(null);
  const [status, setStatus] = useState("loading");
  const [errorMessage, setErrorMessage] = useState(null);
  const [activeTab, setActiveTab] = useState("notFound");
  const [reloadKey, setReloadKey] = useState(0);
  const [showCode, setShowCode] = useState(true);

  useEffect(() => {
    if (hasInitialized.current) return;
    hasInitialized.current = true;

    const raw = localStorage.getItem("nothify_sandbox_request");
    if (!raw) {
      setStatus("missing");
      return;
    }

    localStorage.removeItem("nothify_sandbox_request");
    const parsed = JSON.parse(raw);
    setRequestData(parsed);
    createPreview(parsed);
  }, []);

  useEffect(() => {
    if (!sandboxId) return;

    window.addEventListener("pagehide", () => stopSandbox(sandboxId));
    return () =>
      window.removeEventListener("pagehide", () => stopSandbox(sandboxId));
  }, [sandboxId]);

  const createPreview = async (payload) => {
    if (sandboxId) stopSandbox(sandboxId);

    setStatus("loading");
    setErrorMessage(null);
    setSandboxId(null);
    setPreviewUrl(null);
    setPreviewPaths({});

    try {
      const response = await fetch("/api/sandbox/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to create preview");
      }

      setSandboxId(data.sandboxId);
      setPreviewPaths(data.previewPaths || {});

      // poll until server is ready
      const baseUrl = data.previewUrl;
      const deadline = Date.now() + 120_000;

      const poll = async () => {
        if (Date.now() > deadline) {
          setErrorMessage("Dev server did not start in time. Try retrying.");
          setStatus("error");
          return;
        }
        try {
          const check = await fetch(baseUrl, { mode: "no-cors" });
          setPreviewUrl(baseUrl);
          setStatus("ready");
        } catch {
          setTimeout(poll, 3000);
        }
      };

      poll();
    } catch (error) {
      setErrorMessage(error.message);
      setStatus("error");
    }
  };

  const handleClose = () => {
    stopSandbox(sandboxId);
    window.close();
  };

  const handleReload = () => setReloadKey((n) => n + 1);

  const tabs = requestData
    ? [
        "notFound",
        ...(requestData.errorCode && previewPaths.error ? ["error"] : []),
        ...(requestData.loadingCode && previewPaths.loading ? ["loading"] : []),
      ]
    : [];

  const CODE_BY_TAB = {
    notFound: requestData?.code,
    error: requestData?.errorCode,
    loading: requestData?.loadingCode,
  };

  const activeCode = CODE_BY_TAB[activeTab] || "";
  const highlightedCode = activeCode
    ? hljs.highlightAuto(activeCode).value
    : "";

  const activePath = previewPaths[activeTab] || "";
  const iframeSrc = previewUrl ? `${previewUrl}${activePath}` : "";

  const LOADING_STEPS = [
    "Cloning repository...",
    "Installing dependencies...",
    "Starting dev server...",
    "Warming up Next.js...",
    "Almost ready...",
  ];

  if (status === "missing") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-50 dark:bg-neutral-950 p-4">
        <div className="text-center space-y-4">
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            No preview data found
          </p>
          <Button onClick={handleClose} variant="outline" size="sm">
            <X className="w-4 h-4" />
            Close
          </Button>
        </div>
      </div>
    );
  }

  if (status === "loading") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-neutral-50 dark:bg-neutral-950 gap-0.5">
        <AITextLoading
          texts={[
            "Cloning repository...",
            "Installing dependencies...",
            "Starting dev server...",
            "Warming up Next.js...",
            "Almost ready...",
          ]}
          interval={2500}
        />
        <p className="text-xs text-neutral-400 dark:text-neutral-500">
          takes 60 to 90 seconds
        </p>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-50 dark:bg-neutral-950 p-4">
        <div className="text-center space-y-4 max-w-md">
          <p className="text-sm text-red-600 dark:text-red-400">
            {errorMessage}
          </p>
          <div className="flex items-center justify-center gap-2">
            <Button
              onClick={() => createPreview(requestData)}
              variant="outline"
              size="sm"
            >
              <RefreshCw className="w-4 h-4" />
              Retry
            </Button>
            <Button onClick={handleClose} variant="outline" size="sm">
              <X className="w-4 h-4" />
              Close
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-neutral-50 dark:bg-neutral-950">
      <div className="border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shrink-0">
        <div className="px-4 sm:px-6 py-3 sm:py-4 space-y-2">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-1">
              <h1 className="text-base sm:text-lg font-semibold truncate">
                {requestData?.templateName || "Preview"}
              </h1>
              <code className="text-xs bg-neutral-100 dark:bg-neutral-800 px-1.5 py-0.5 rounded font-mono truncate inline-block max-w-full">
                {requestData?.targetFile}
              </code>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                onClick={() => setShowCode((v) => !v)}
                variant="outline"
                size="sm"
              >
                <Code2 className="w-4 h-4" />
                <span className="hidden sm:inline">
                  {showCode ? "Hide code" : "Show code"}
                </span>
              </Button>
              <Button onClick={handleClose} variant="outline" size="sm">
                <X className="w-4 h-4" />
                Close
              </Button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 flex-wrap">
            {tabs.length > 1 && (
              <div className="flex items-center gap-1">
                {tabs.map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`text-xs px-2.5 py-1 rounded-full transition-colors ${
                      activeTab === tab
                        ? "bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900"
                        : "bg-neutral-100 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-400 hover:bg-neutral-200 dark:hover:bg-neutral-700"
                    }`}
                  >
                    {TAB_LABELS[tab] || tab}
                  </button>
                ))}
              </div>
            )}

            <button
              onClick={handleReload}
              className="flex items-center gap-1 text-[11px] text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200"
            >
              <RefreshCw className="w-3 h-3" />
              Reload
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-hidden flex flex-col md:flex-row">
        {showCode && (
          <div className="order-2 md:order-1 w-full md:w-[45%] h-[35vh] md:h-full overflow-auto border-b md:border-b-0 md:border-r border-neutral-200 dark:border-neutral-800 bg-[#282c34]">
            <pre className="text-xs p-4 m-0">
              <code
                className="hljs"
                dangerouslySetInnerHTML={{ __html: highlightedCode }}
              />
            </pre>
          </div>
        )}

        <div className="order-1 md:order-2 flex-1 min-h-0">
          <iframe
            key={`${activeTab}-${reloadKey}`}
            src={iframeSrc}
            className="w-full h-full border-0"
            title="Live preview"
          />
        </div>
      </div>
    </div>
  );
}
