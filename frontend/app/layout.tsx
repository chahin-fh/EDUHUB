import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import Sidebar from "@/components/sidebar";
import { AuthProvider } from "@/contexts/AuthContext";
import { RealtimeProvider } from "@/contexts/RealtimeContext";
import { ThemeProvider } from "@/components/theme-provider";
import ChatWidget from "@/components/chat-widget";
import MotionProvider from "@/components/motion-provider";
import { Toaster } from "@/components/ui/sonner";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: {
    default: "EduHub – Apprendre entre étudiants",
    template: "%s | EduHub",
  },
  description:
    "Trouvez un étudiant qui maîtrise votre matière, suivez des cours et progressez ensemble sur EduHub.",
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon-light-32x32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: "/apple-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f7fa" },
    { media: "(prefers-color-scheme: dark)", color: "#0e121b" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <body
        className={`${inter.className} antialiased min-h-screen flex flex-col`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <MotionProvider>
            <AuthProvider>
              <RealtimeProvider>
                <Sidebar />
                {/* pt-14 : hauteur de la barre mobile ; ml-64 : barre latérale */}
                <main className="flex-1 min-w-0 pt-14 lg:pt-0 lg:ml-64">
                  {children}
                </main>
                <ChatWidget />
                <Toaster position="top-right" richColors closeButton />
              </RealtimeProvider>
            </AuthProvider>
          </MotionProvider>
          {/* Le script n'existe que sur Vercel */}
          {process.env.VERCEL && <Analytics />}
        </ThemeProvider>
      </body>
    </html>
  );
}
