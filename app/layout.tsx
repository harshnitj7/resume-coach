import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "The Redline — AI Resume & Cover Letter Coach",
  description:
    "Paste a resume or cover letter and get it marked up like a copyeditor would: a score, honest strengths and weaknesses, ATS keyword gaps, and line-by-line rewrites.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-body antialiased">{children}</body>
    </html>
  );
}
