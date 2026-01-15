import React from "react";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-neutral-50 dark:bg-neutral-950">
      <div className="text-center space-y-4">
        <h1 className="text-6xl font-light text-neutral-900 dark:text-neutral-100">
          404
        </h1>
        <p className="text-lg text-neutral-600 dark:text-neutral-400">
          Page not found
        </p>
        <p className="text-sm text-neutral-500 dark:text-neutral-400">
          The page you're looking for doesn't exist.
        </p>
        <a
          href="/"
          className="inline-block mt-6 text-sm transition-colors text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100"
        >
          Return home
        </a>
      </div>
    </div>
  );
}
