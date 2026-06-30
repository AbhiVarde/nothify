import {
  ArrowRight,
  GitBranch,
  GitCommit,
  MessageSquare,
  File,
  Upload,
  X,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

function CommitRow({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start gap-3 py-2.5 border-b border-neutral-200 dark:border-neutral-800 last:border-0">
      <div className="flex items-center gap-2 w-24 shrink-0 mt-0.5">
        <Icon className="w-3.5 h-3.5 text-neutral-400 dark:text-neutral-500 shrink-0" />
        <span className="text-xs text-neutral-500 dark:text-neutral-400">
          {label}
        </span>
      </div>
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  );
}

function Mono({ children, asLink, href }) {
  const cls = "text-xs font-mono break-all block";
  if (asLink) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        className={`${cls} text-blue-500 dark:text-blue-400 hover:underline`}
      >
        {children}
      </a>
    );
  }
  return (
    <span className={`${cls} text-neutral-900 dark:text-neutral-100`}>
      {children}
    </span>
  );
}

function CloseButton({ onClose }) {
  return (
    <button
      onClick={onClose}
      className="cursor-pointer text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 transition-colors shrink-0"
    >
      <X className="w-4 h-4" />
    </button>
  );
}

export function PRSuccessDialog({ prResult, onClose }) {
  return (
    <AlertDialog open={true} onOpenChange={onClose}>
      <AlertDialogContent className="border-neutral-200 dark:border-neutral-800 max-w-lg w-full">
        <AlertDialogHeader>
          <div className="flex items-start justify-between">
            <div>
              <AlertDialogTitle className="text-neutral-900 dark:text-neutral-100">
                Pull Request Created
              </AlertDialogTitle>
              <AlertDialogDescription className="text-neutral-500 dark:text-neutral-400 mt-1">
                PR #{prResult.pr_number} has been opened and is ready for
                review.
              </AlertDialogDescription>
            </div>
            <CloseButton onClose={onClose} />
          </div>
        </AlertDialogHeader>

        <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 px-4 divide-y divide-neutral-100 dark:divide-neutral-800">
          <CommitRow icon={GitBranch} label="Branch">
            <Mono>{prResult.branch}</Mono>
          </CommitRow>

          {prResult.commit && (
            <CommitRow icon={GitCommit} label="Commit">
              <span className="text-xs font-mono bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 px-2 py-0.5 rounded-full">
                {prResult.commit}
              </span>
            </CommitRow>
          )}

          {prResult.commitMessage && (
            <CommitRow icon={MessageSquare} label="Message">
              <Mono>{prResult.commitMessage}</Mono>
            </CommitRow>
          )}

          {prResult.targetFile &&
            !prResult.errorTargetFile &&
            !prResult.loadingTargetFile && (
              <CommitRow icon={File} label="File">
                <Mono asLink href={prResult.pr_url}>
                  {prResult.targetFile}
                </Mono>
              </CommitRow>
            )}

          {prResult.targetFile &&
            (prResult.errorTargetFile || prResult.loadingTargetFile) && (
              <CommitRow icon={File} label="Files">
                <div className="space-y-1">
                  <Mono asLink href={prResult.pr_url}>
                    {prResult.targetFile}
                  </Mono>
                  {prResult.errorTargetFile && (
                    <Mono asLink href={prResult.pr_url}>
                      {prResult.errorTargetFile}
                    </Mono>
                  )}
                  {prResult.loadingTargetFile && (
                    <Mono asLink href={prResult.pr_url}>
                      {prResult.loadingTargetFile}
                    </Mono>
                  )}
                </div>
              </CommitRow>
            )}

          {prResult.commit && prResult.prevCommit && (
            <CommitRow icon={Upload} label="Pushed to">
              <div className="flex items-center gap-1 text-xs font-mono text-neutral-700 dark:text-neutral-300 flex-wrap">
                <span className="text-neutral-500 dark:text-neutral-400 break-all">
                  origin/{prResult.branch}
                </span>
                <span className="flex items-center gap-1 text-neutral-400 shrink-0">
                  ({prResult.prevCommit}
                  <ArrowRight className="w-3 h-3 inline" />
                  {prResult.commit})
                </span>
              </div>
            </CommitRow>
          )}
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function PRErrorDialog({ error, onClose }) {
  return (
    <AlertDialog open={true} onOpenChange={onClose}>
      <AlertDialogContent className="border-neutral-200 dark:border-neutral-800">
        <AlertDialogHeader>
          <div className="flex items-start justify-between">
            <div>
              <AlertDialogTitle className="text-neutral-900 dark:text-neutral-100">
                PR Creation Failed
              </AlertDialogTitle>
              <AlertDialogDescription className="text-neutral-600 dark:text-neutral-400 mt-1">
                {error}
              </AlertDialogDescription>
            </div>
            <CloseButton onClose={onClose} />
          </div>
        </AlertDialogHeader>
      </AlertDialogContent>
    </AlertDialog>
  );
}
