import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { strings } from "@/lib/i18n";
import { LanguageProvider } from "@/lib/LanguageContext";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: strings.appName,
  description: strings.appSubtitle,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                var theme = localStorage.getItem('theme');
                if (theme === 'dark' || (!theme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
                  document.documentElement.classList.add('dark');
                } else {
                  document.documentElement.classList.remove('dark');
                }
              } catch (_) {}
            `,
          }}
        />
      </head>
      <body
        className={`${inter.className} min-h-screen bg-stone-50 text-gray-900 antialiased transition-colors duration-200 dark:bg-navy-950 dark:text-gray-100`}
      >
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}