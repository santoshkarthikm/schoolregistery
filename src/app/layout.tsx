import type { Metadata } from "next";
import "./globals.css";
import { PortalProvider } from "@/lib/store";

export const metadata: Metadata = {
  title: "EduPulse — Student Attendance, Fees, Diary & LLM Portal",
  description:
    "Modern student attendance register, fee ledger in Rupees, daily diary publisher, and LLM complaint desk.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full bg-[#0d0f13]">
      <body className="h-full bg-[#0d0f13] text-slate-100 antialiased">
        <PortalProvider>{children}</PortalProvider>
      </body>
    </html>
  );
}
