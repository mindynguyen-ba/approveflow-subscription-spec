import { notFound } from "next/navigation";
import Workspace from "../../../components/workspace/Workspace";
import { dedicatedBillingWorkspace } from "../../../lib/server/billing/infrastructure";
import { routeFromPath } from "../../../lib/workspace-routes";

export default async function Page({
  params,
}: {
  params: Promise<{ path?: string[] }>;
}) {
  const { path = [] } = await params;
  const route = routeFromPath("/" + path.join("/"));
  if (!route) notFound();
  return (
    <Workspace
      initialRoute={route}
      billingWorkspace={dedicatedBillingWorkspace() ?? undefined}
      billingEnabled={process.env.APPROVEFLOW_DEMO_BILLING === "1"}
    />
  );
}
