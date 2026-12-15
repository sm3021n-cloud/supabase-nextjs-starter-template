import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "next-themes";
import { Toaster } from "sonner";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "PIP BRIDGE-FX | Forex & crypto trading",
  description: "Trade forex and crypto in paper mode or connect MetaTrader 5 for live quotes and orders.",
  openGraph: {
    title: "PIP BRIDGE-FX | Forex & crypto trading",
    description: "Trade forex and crypto in paper mode or connect MetaTrader 5 for live quotes and orders.",
    siteName: "PIP BRIDGE-FX",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "PIP BRIDGE-FX | Forex & crypto trading",
    description: "Trade forex and crypto in paper mode or connect MetaTrader 5 for live quotes and orders.",
  },
};

/**
 * Root layout applied to the entire app (public + protected routes).
 * Sets fonts, theme provider, and global toasts.
 */
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased w-full min-h-screen`}
      >
       <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <Toaster position="top-right" />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
