import { Geist, Geist_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "Nothify - AI-Powered 404 Page Generator for Next.js",
  description:
    "AI-powered agent for autonomous 404 page generation and GitHub integration. Automatically detects your Next.js stack, generates custom error pages, and creates pull requests.",
  keywords: [
    "404 page generator",
    "Next.js error pages",
    "AI code generation",
    "GitHub automation",
    "custom 404 page",
    "Next.js tools",
    "error page templates",
    "automatic PR creation",
    "TypeScript 404 page",
    "Tailwind CSS 404",
  ],
  authors: [{ name: "Abhi Varde", url: "https://abhivarde.in" }],
  creator: "Abhi Varde",
  publisher: "Abhi Varde",
  metadataBase: new URL("https://nothify.abhivarde.in"),
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Nothify - AI-Powered 404 Page Generator for Next.js",
    description:
      "AI-powered agent for autonomous 404 page generation and GitHub integration. Automatically detects your Next.js stack, generates custom error pages, and creates pull requests.",
    url: "https://nothify.abhivarde.in",
    siteName: "Nothify",
    locale: "en_US",
    type: "website",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Nothify - AI-Powered 404 Page Generator",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Nothify - AI-Powered 404 Page Generator for Next.js",
    description:
      "AI-powered agent for autonomous 404 page generation and GitHub integration. Automatically detects your Next.js stack and creates custom error pages.",
    images: ["/og-image.png"],
    creator: "@abhivarde",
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
    <html lang="en">
      <head>
        <link rel="canonical" href="https://nothify.abhivarde.in" />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
        <Analytics />
      </body>
    </html>
  );
}
