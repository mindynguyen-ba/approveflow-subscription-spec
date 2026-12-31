import Link from "next/link";
import { ArrowLeft, Sparkle } from "lucide-react";

export default function NotFound() {
  return (
    <main className="workspace-shell not-found-page">
      <section className="dashboard-panel not-found-panel">
        <span className="agency-name">
          <Sparkle size={16} /> ApproveFlow
        </span>
        <h1>Page not found</h1>
        <p>Return to the workspace to find your clients, content and plans.</p>
        <Link className="dashboard-action filled" href="/">
          <ArrowLeft size={14} /> Back to workspace
        </Link>
      </section>
    </main>
  );
}
