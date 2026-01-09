export default function Illustrated404({ theme = "light" }) {
  const isDark = theme === "dark";

  return (
    <div
      className={`min-h-screen flex items-center justify-center px-4 ${
        isDark ? "bg-neutral-900" : "bg-neutral-50"
      }`}
    >
      <div className="max-w-lg w-full text-center space-y-8">
        <div className="space-y-4">
          <div
            className={`text-9xl font-light ${
              isDark ? "text-neutral-800" : "text-neutral-200"
            }`}
          >
            404
          </div>
          <div className="space-y-2">
            <h1
              className={`text-3xl font-medium ${
                isDark ? "text-white" : "text-neutral-900"
              }`}
            >
              Lost in space?
            </h1>
            <p className={isDark ? "text-neutral-300" : "text-neutral-600"}>
              The page you're looking for seems to have drifted away.
            </p>
            <p
              className={`text-sm ${
                isDark ? "text-neutral-500" : "text-neutral-500"
              }`}
            >
              Don't worry, you can always navigate back home.
            </p>
          </div>
        </div>
        <a
          href="/"
          className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm rounded-md transition-colors ${
            isDark
              ? "text-neutral-300 hover:text-white border border-neutral-700 hover:border-neutral-600"
              : "text-neutral-700 hover:text-neutral-900 border border-neutral-300 hover:border-neutral-400"
          }`}
        >
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M10 19l-7-7m0 0l7-7m-7 7h18"
            />
          </svg>
          Back to home
        </a>
      </div>
    </div>
  );
}
