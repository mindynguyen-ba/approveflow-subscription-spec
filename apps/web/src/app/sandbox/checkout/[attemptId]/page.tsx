import { notFound } from "next/navigation";
import { isPublicShowcase } from "../../../../lib/server/showcase";
import SandboxPayment from "../../../../components/workspace/SandboxPayment";

export default async function Page({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  if (isPublicShowcase() || process.env.APPROVEFLOW_DEMO_BILLING !== "1") notFound();
  const { attemptId } = await params;
  return <SandboxPayment attemptId={attemptId} />;
}
