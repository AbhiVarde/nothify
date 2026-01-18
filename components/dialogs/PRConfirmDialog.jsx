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
      code: generatedCode.code,
      targetFile: generatedCode.targetFile,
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
            404 Page Ready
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
              {generatedCode?.detection?.language === "ts"
                ? "TypeScript"
                : "JavaScript"}{" "}
              · {generatedCode?.detection?.cssFramework} ·{" "}
              {generatedCode?.detection?.router === "app"
                ? "App Router"
                : "Pages Router"}
            </p>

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
                  Connect GitHub to create a pull request, or download the code
                  to add it manually.
                </p>
              </div>
            )}

            <div className="pt-2">
              <Button
                onClick={handlePreview}
                variant="outline"
                className="w-full border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-neutral-100"
              >
                <Eye className="w-4 h-4 mr-2" />
                Preview
              </Button>
            </div>
          </div>
        </div>
        <AlertDialogFooter className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          {user ? (
            <AlertDialogAction
              onClick={onCreatePR}
              className="inline-flex items-center gap-1.5 bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 hover:bg-neutral-800 dark:hover:bg-neutral-200 focus-visible:ring-0 focus-visible:ring-offset-0"
            >
              <Github className="w-4 h-4" />
              <span>{needsFork ? "Fork & Create PR" : "Create PR"}</span>
            </AlertDialogAction>
          ) : (
            <AlertDialogAction
              onClick={onConnectGitHub}
              disabled={isAuthLoading}
              className="inline-flex items-center gap-1.5 bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 hover:bg-neutral-800 dark:hover:bg-neutral-200 focus-visible:ring-0 focus-visible:ring-offset-0"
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
            <Download className="w-4 h-4 mr-2" />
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
