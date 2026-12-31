import type { Metadata } from "next";
import "./globals.css";
import "../components/workspace/workspace.css";
import "../components/workspace/client-dashboard.css";
import "../components/workspace/support.css";
export const metadata: Metadata = {
  title: "ApproveFlow | Agency workspace",
  description:
    "ApproveFlow portfolio foundation — fictional agency sample data.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
