import { Github, Download, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export function PRConfirmDialog({
  generatedCode,
  generatedError,
  generatedLoading,
  user,
  needsFork,
  isAuthLoading,
  onCancel,
  onDownload,
  onCreatePR,
  onConnectGitHub,
  selectedTemplate,
  selectedTheme,
}) {
  const handlePreview = () => {
    const previewData = {
      files: {
        notFound: {
          code: generatedCode.code,
          targetFile: generatedCode.targetFile,
        },
        ...(generatedError && {
          error: {
            code: generatedError.code,
            targetFile: generatedError.targetFile,
          },
        }),
        ...(generatedLoading && {
          loading: {
            code: generatedLoading.code,
            targetFile: generatedLoading.targetFile,
          },
        }),
      },
      detection: generatedCode.detection,
      templateName: selectedTemplate,
      theme: selectedTheme,
    };
    sessionStorage.setItem("nothify_preview_data", JSON.stringify(previewData));
    window.open("/preview/generated", "_blank");
  };

  return (
    <AlertDialog open={true} onOpenChange={onCancel}>
      <AlertDialogContent className="border-neutral-200 dark:border-neutral-800 max-w-2xl">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-neutral-900 dark:text-neutral-100">
            {generatedError || generatedLoading
              ? "Pages Ready"
              : "404 Page Ready"}
          </AlertDialogTitle>
        </AlertDialogHeader>

        <div className="px-6 py-4 space-y-4">
          {/* Files generated */}
          <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 divide-y divide-neutral-100 dark:divide-neutral-800">
            <div className="flex items-center gap-3 px-4 py-2.5">
              <span className="text-xs text-neutral-400 dark:text-neutral-500 w-20 shrink-0">
                not-found
              </span>
              <code className="text-xs bg-neutral-100 dark:bg-neutral-800 px-1.5 py-0.5 rounded font-mono text-neutral-900 dark:text-neutral-100">
                {generatedCode?.targetFile}
              </code>
            </div>
            {generatedError && (
              <div className="flex items-center gap-3 px-4 py-2.5">
                <span className="text-xs text-neutral-400 dark:text-neutral-500 w-20 shrink-0">
                  error
                </span>
                <code className="text-xs bg-neutral-100 dark:bg-neutral-800 px-1.5 py-0.5 rounded font-mono text-neutral-900 dark:text-neutral-100">
                  {generatedError?.targetFile}
                </code>
              </div>
            )}
            {generatedLoading && (
              <div className="flex items-center gap-3 px-4 py-2.5">
                <span className="text-xs text-neutral-400 dark:text-neutral-500 w-20 shrink-0">
                  loading
                </span>
                <code className="text-xs bg-neutral-100 dark:bg-neutral-800 px-1.5 py-0.5 rounded font-mono text-neutral-900 dark:text-neutral-100">
                  {generatedLoading?.targetFile}
                </code>
              </div>
            )}
            <div className="flex items-center gap-3 px-4 py-2.5">
              <span className="text-xs text-neutral-400 dark:text-neutral-500 w-20 shrink-0">
                stack
              </span>
              <span className="text-xs text-neutral-600 dark:text-neutral-400">
                {generatedCode?.detection?.language === "ts"
                  ? "TypeScript"
                  : "JavaScript"}
                {" · "}
                {generatedCode?.detection?.cssFramework}
                {" · "}
                {generatedCode?.detection?.router === "app"
                  ? "App Router"
                  : "Pages Router"}
              </span>
            </div>
          </div>

          {/* Fork / auth notice */}
          {user && needsFork && (
            <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
              <p className="text-sm text-blue-900 dark:text-blue-100 font-medium">
                Fork Required
              </p>
              <p className="text-sm text-blue-700 dark:text-blue-300 mt-1">
                This repository will be forked to your account to create the
                pull request.
              </p>
            </div>
          )}

          {!user && (
            <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
              <p className="text-sm text-blue-900 dark:text-blue-100 font-medium">
                Want to create a PR automatically?
              </p>
              <p className="text-sm text-blue-700 dark:text-blue-300 mt-1">
                Connect GitHub to create a pull request, or download the code to
                add it manually.
              </p>
            </div>
          )}

          <Button
            onClick={handlePreview}
            variant="outline"
            className="w-full border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-neutral-100"
          >
            <Eye className="w-4 h-4" />
            Preview
          </Button>
        </div>

        <AlertDialogFooter className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          {user ? (
            <AlertDialogAction
              onClick={onCreatePR}
              className="inline-flex items-center gap-0.5 bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 hover:bg-neutral-800 dark:hover:bg-neutral-200 focus-visible:ring-0 focus-visible:ring-offset-0"
            >
              <Github className="w-4 h-4" />
              <span>{needsFork ? "Fork & Create PR" : "Create PR"}</span>
            </AlertDialogAction>
          ) : (
            <AlertDialogAction
              onClick={onConnectGitHub}
              disabled={isAuthLoading}
              className="inline-flex items-center gap-0.5 bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 hover:bg-neutral-800 dark:hover:bg-neutral-200 focus-visible:ring-0 focus-visible:ring-offset-0"
            >
              <Github className="w-4 h-4" />
              <span>{isAuthLoading ? "Connecting..." : "Connect GitHub"}</span>
            </AlertDialogAction>
          )}
          <Button
            onClick={onDownload}
            variant="outline"
            className="border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-neutral-100 focus-visible:ring-0 focus-visible:ring-offset-0"
          >
            <Download className="w-4 h-4" />
            Download
          </Button>
          <AlertDialogCancel
            onClick={onCancel}
            className="border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-neutral-100 focus-visible:ring-0 focus-visible:ring-offset-0"
          >
            Cancel
          </AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
