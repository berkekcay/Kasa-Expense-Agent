import type { Metadata, Viewport } from "next";
import { Reddit_Mono, Reddit_Sans } from "next/font/google";
import { Suspense } from "react";
import { AppFrame, FrameLoading } from "@/components/AppFrame";
import { LocaleRoot } from "@/components/LocaleRoot";
import { ToastProvider } from "@/components/Toast";
import { BOOT_SCRIPT } from "@/lib/boot";
import "./globals.css";

// Both families draw their own ₺ and Turkish letters. The mono is only for the receipt.
const sans = Reddit_Sans({ subsets: ["latin", "latin-ext"], variable: "--font-ui", display: "swap" });
const mono = Reddit_Mono({ subsets: ["latin", "latin-ext"], variable: "--font-receipt", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Kasa", template: "%s · Kasa" },
  description: "AI money assistant for students and shared flats.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#eceef6" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0d16" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // data-theme is set before paint by BOOT_SCRIPT when the user picked light or dark.
    <html lang="en" className={`h-full antialiased ${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
      </head>
      <body className="min-h-full font-sans">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-[60] focus:rounded-md focus:bg-card focus:px-3 focus:py-2"
        >
          Skip to content
        </a>
        <ToastProvider>
          <LocaleRoot>
            {/* The frame reads the pathname, which suspends on routes with request-time params. */}
            <Suspense fallback={<FrameLoading />}>
              {/* Sidebar for app pages, a bare frame for sign-in and info pages, and the
                  accounts-mode guard. */}
              <AppFrame>{children}</AppFrame>
            </Suspense>
          </LocaleRoot>
        </ToastProvider>
      </body>
    </html>
  );
}
