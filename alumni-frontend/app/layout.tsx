import type { Metadata } from "next";
import "./globals.css";
import LayoutWrapper from "@/components/common/LayoutWrapper";

export const metadata: Metadata = {
  title: "Alumni Network - Azamgarh Government Polytechnics",
  description: "Alumni directory and institutional portal for Savitri Bai Phule Government Polytechnic, Azamgarh and Government Polytechnic Bhilihili, Azamgarh.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="flex flex-col min-h-screen">
        <LayoutWrapper>{children}</LayoutWrapper>
      </body>
    </html>
  );
}
