import type { Metadata } from "next";
import "./workspace.css";
import "./thai-fonts.css";
import "./theme-preview.css";
import "./components-refinement.css";
import LanguageControl from '../components/language-control';

export const metadata: Metadata = {
  title: "Krones | Overhaul Workspace",
  description: "Shared overhaul projects, receipt checks and engineering quality actions.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased"><LanguageControl/>{children}</body>
    </html>
  );
}
