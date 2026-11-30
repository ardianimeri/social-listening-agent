import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { SignOutButton } from "@/components/sign-out-button";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Social Listening Outreach Agent",
  description: "Find people discussing life events and draft thoughtful replies for human review.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6 sm:py-4">
            <Link href="/" className="shrink-0 font-semibold">
              Social Listening <span className="text-rose-600">Agent</span>
            </Link>
            <div className="flex items-center gap-4">
              <p className="hidden text-xs text-slate-500 md:block">
                Nothing is sent automatically. A person reviews every message.
              </p>
              <Suspense fallback={null}>
                <SignOutButton />
              </Suspense>
            </div>
          </div>
        </header>
        <p className="border-b border-slate-200 bg-white px-4 pb-2 text-xs text-slate-500 md:hidden">
          Nothing is sent automatically. A person reviews every message.
        </p>
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>
      </body>
    </html>
  );
}
