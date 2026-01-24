export default function Illustrated404({ theme = "light" }) {
  const isDark = theme === "dark";

  return (
    <div className="min-h-screen flex items-center justify-center px-4 relative overflow-hidden">
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{
          backgroundImage:
            "url(https://images.unsplash.com/photo-1579762593217-46655e4e7efc?q=80&w=1217&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D)",
        }}
      />
      <div
        className={`absolute inset-0 ${isDark ? "bg-black/50" : "bg-white/10"}`}
      />

      <div className="max-w-lg w-full text-center space-y-8 relative z-10">
        <div className="space-y-4">
          <div
            className={`text-9xl font-light ${
              isDark ? "text-white" : "text-black"
            }`}
          >
            404
          </div>
          <div className="space-y-2">
            <h1
              className={`text-3xl font-medium ${
                isDark ? "text-white" : "text-black"
              }`}
            >
              Lost in space?
            </h1>
            <p className={isDark ? "text-white" : "text-black"}>
              The page you're looking for seems to have drifted away.
            </p>
            <p className={`text-sm ${isDark ? "text-white" : "text-black"}`}>
              Don't worry, you can always navigate back home.
            </p>
          </div>
        </div>
        <a
          href="/"
          className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm rounded-md transition-colors ${
            isDark
              ? "text-white hover:text-white/80 border border-white/30 hover:border-white/50"
              : "text-black hover:text-black/80 border border-black/30 hover:border-black/50"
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
