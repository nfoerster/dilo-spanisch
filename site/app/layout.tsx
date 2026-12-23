import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Dilo · Spanisch für die Reise",
  description: "Dein Spanischkurs mit kurzen Lektionen, Gesprächen und persönlichem KI-Tutor.",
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
    <html lang="de">
      <body className="antialiased">{children}</body>
    </html>
  );
}
