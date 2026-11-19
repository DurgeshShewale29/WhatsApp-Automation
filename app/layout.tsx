import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Life Admin Autopilot",
  description: "Never miss a bill, subscription renewal, or document expiry.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
