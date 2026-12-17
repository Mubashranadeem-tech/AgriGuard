import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "AgriGuard | Insect Identification & Crop Protection",
  description:
    "Insect identification, pest prevention library, farming assistant, weather advisory, and crop journal.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={jakarta.variable}>
      <body className="min-h-screen bg-[#FBFBF6] text-[#1F2933]">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
