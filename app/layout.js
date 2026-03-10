import { Plus_Jakarta_Sans, Fira_Code } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "sonner";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-sans-base",
  subsets: ["latin"],
});

const firaCode = Fira_Code({
  variable: "--font-mono-base",
  subsets: ["latin"],
});

export const metadata = {
  title:
    "Nothify // Autonomous 404 Page Generator for Next.js | AI-Powered GitHub Integration",
  description:
    "Paste any Next.js GitHub repo, choose a template, and Nothify autonomously detects your setup, generates a custom 404 page, and creates a PR. Works with public, private, and forked repositories. No configuration needed.",
  keywords: [
    "404 page generator",
    "Next.js error pages",
    "AI code generation",
    "GitHub automation",
    "custom 404 page",
    "Next.js tools",
    "autonomous agent",
    "automatic PR creation",
    "GitHub forking",
    "private repository",
    "App Router 404",
    "Pages Router 404",
    "TypeScript 404 page",
    "Tailwind CSS 404",
    "Next.js templates",
    "error page templates",
    "Groq AI",
    "GitHub OAuth",
  ],
  authors: [{ name: "Abhi Varde", url: "https://abhivarde.in" }],
  creator: "Abhi Varde",
  publisher: "Abhi Varde",
  metadataBase: new URL("https://nothify.abhivarde.in"),
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Nothify // Autonomous 404 Page Generator for Next.js",
    description:
      "Paste any GitHub repo, choose a template, and Nothify autonomously generates a custom 404 page matching your exact setup. Handles public repos, private repos, and automatic forking. Download code or create PR instantly.",
    url: "https://nothify.abhivarde.in",
    siteName: "Nothify",
    locale: "en_US",
    type: "website",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Nothify - Autonomous 404 Page Generator with AI-Powered GitHub Integration",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Nothify // Autonomous 404 Page Generator for Next.js",
    description:
      "Paste any Next.js repo, choose a template, and Nothify detects your setup, generates a custom 404, and creates a PR. Works with public/private repos. State preserved through OAuth.",
    images: ["/og-image.png"],
    creator: "@varde_abhi",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: "/favicon.ico",
    shortcut: "/favicon.ico",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="canonical" href="https://nothify.abhivarde.in" />
      </head>
      <body
        className={`${plusJakartaSans.variable} ${firaCode.variable} antialiased`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
          <Toaster
            position="bottom-right"
            theme="system"
            toastOptions={{
              classNames: {
                toast:
                  "bg-background text-foreground border border-border shadow-lg rounded-xl",
                title: "text-sm font-medium",
                description: "text-xs text-muted-foreground",
                actionButton:
                  "bg-primary text-primary-foreground hover:bg-primary/90",
                cancelButton:
                  "bg-secondary text-secondary-foreground hover:bg-secondary/90",
              },
            }}
          />
          <Analytics />
        </ThemeProvider>
      </body>
    </html>
  );
}
