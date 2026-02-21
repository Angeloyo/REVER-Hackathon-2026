import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "REVER Hackathon",
  description: "Live hackathon leaderboard",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased overflow-hidden">
        {children}
      </body>
    </html>
  );
}
