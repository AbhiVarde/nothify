import { ExternalLink } from "lucide-react";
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

export function PRSuccessDialog({ prResult, onClose }) {
  return (
    <AlertDialog open={true} onOpenChange={onClose}>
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
            onClick={onClose}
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
  );
}

export function PRErrorDialog({ error, onClose }) {
  return (
    <AlertDialog open={true} onOpenChange={onClose}>
      <AlertDialogContent className="border-neutral-200 dark:border-neutral-800">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-neutral-900 dark:text-neutral-100">
            Failed to Create PR
          </AlertDialogTitle>
          <AlertDialogDescription className="text-neutral-600 dark:text-neutral-400">
            {error}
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
