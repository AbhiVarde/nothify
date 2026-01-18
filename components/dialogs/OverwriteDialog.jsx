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

export function OverwriteDialog({ detectionResult, onConfirm, onCancel }) {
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
          <AlertDialogAction
            onClick={onConfirm}
            className="bg-neutral-900 text-white hover:bg-neutral-800 focus-visible:ring-0 focus-visible:ring-offset-0"
          >
            Yes, Replace
          </AlertDialogAction>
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
