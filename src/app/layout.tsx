import type { Metadata } from "next";
import { ThemeProvider } from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "Household Cashflow — Smart Expense Tracking",
  description:
    "Track your daily expenses, manage budgets, and get spending analytics with Household Cashflow. A cycle-based personal finance tracker.",
  openGraph: {
    title: "Household Cashflow",
    description: "Smart cycle-based expense tracking for couples",
    type: "website",
  },
  icons: {
    icon: "/icon.png?v=6",
    apple: "/apple-icon.png?v=6",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Satoshi font from FontShare */}
        <link
          href="https://api.fontshare.com/v2/css?f[]=satoshi@900,700,500,300,400&display=swap"
          rel="stylesheet"
        />
        {/* JetBrains Mono from Google Fonts */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-light-bg dark:bg-dark-bg text-stone-900 dark:text-zinc-50 min-h-screen antialiased">
        <ThemeProvider>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
