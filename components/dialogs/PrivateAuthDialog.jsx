import { Github } from "lucide-react";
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

export function PrivateAuthDialog({ isAuthLoading, onCancel, onConnect }) {
  return (
    <AlertDialog open={true} onOpenChange={onCancel}>
      <AlertDialogContent className="border-neutral-200 dark:border-neutral-800">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-neutral-900 dark:text-neutral-100">
            Private Repository Access
          </AlertDialogTitle>
          <AlertDialogDescription className="text-neutral-600 dark:text-neutral-400">
            This repository is private. Connect your GitHub account to continue.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel
            onClick={onCancel}
            className="border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-neutral-100 focus-visible:ring-0 focus-visible:ring-offset-0"
          >
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={onConnect}
            disabled={isAuthLoading}
            className="inline-flex items-center gap-1.5 bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 hover:bg-neutral-800 dark:hover:bg-neutral-200 focus-visible:ring-0 focus-visible:ring-offset-0"
          >
            <Github className="h-4 w-4" />
            <span>{isAuthLoading ? "Connecting..." : "Connect GitHub"}</span>
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
