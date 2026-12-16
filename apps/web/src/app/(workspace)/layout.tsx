import { SupportLayout } from "../../components/workspace/Support";

export default function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SupportLayout key="studio-agency:demo-owner">{children}</SupportLayout>
  );
}
