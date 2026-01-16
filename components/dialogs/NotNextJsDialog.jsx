import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export function NotNextJsDialog({ detectionResult, onClose }) {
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
    <AlertDialog open={true} onOpenChange={onClose}>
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
            onClick={onClose}
            className="bg-neutral-900 text-white hover:bg-neutral-800 focus-visible:ring-0 focus-visible:ring-offset-0"
          >
            OK
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
