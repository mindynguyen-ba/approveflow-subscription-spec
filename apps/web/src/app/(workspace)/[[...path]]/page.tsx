import { notFound, redirect } from "next/navigation";
import Workspace from "../../../components/workspace/Workspace";
import { dedicatedBillingWorkspace } from "../../../lib/server/billing/infrastructure";
import { isPublicShowcase } from "../../../lib/server/showcase";
import { routeFromPath } from "../../../lib/workspace-routes";

export default async function Page({
  params,
}: {
  params: Promise<{ path?: string[] }>;
}) {
  const { path = [] } = await params;
  const route = routeFromPath("/" + path.join("/"));
  if (!route) notFound();
  const showcase = isPublicShowcase();
  if (showcase && route.page === "Plans & usage" && route.billing) redirect("/plans");
  return (
    <Workspace
      initialRoute={route}
      readOnly={showcase}
      billingWorkspace={showcase ? undefined : dedicatedBillingWorkspace() ?? undefined}
      billingEnabled={!showcase && process.env.APPROVEFLOW_DEMO_BILLING === "1"}
    />
  );
}
