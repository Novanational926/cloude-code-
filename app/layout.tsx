import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "College Academic RAG",
  description: "Private, institution-grounded academic assistant"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
