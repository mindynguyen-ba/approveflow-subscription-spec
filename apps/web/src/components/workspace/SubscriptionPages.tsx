"use client";
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Crown,
  CircleAlert,
  Folder,
  HardDrive,
  Layers3,
  ShieldCheck,
  Users,
  Check,
} from "lucide-react";
import {
  plans,
  classifyPlanChange,
  limitLabel,
  vnd,
  type Plan,
} from "../../lib/entitlements/catalogue";
import { usage } from "../../lib/demo/fixtures";
import {
  Action,
  PageHeader,
  PanelHeading,
  Quota,
  StatusPill,
} from "./WorkspaceUI";

import { type BillingView } from "../../lib/workspace-routes";
import { type BillingConnection } from "../../lib/billing-client";
import {
  BillingSignIn,
  BillingSignOut,
  UpgradeProgress,
  UpgradeQuote,
} from "./UpgradeFlow";
import type { SubscriptionContext } from "../../lib/billing-types";

const billingDate = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });

const changeLink = {
  PAYMENT_PENDING: "View payment status",
  PAYMENT_FAILED: "Review payment recovery",
  ACTIVATION_PENDING: "View activation progress",
  ACTIVATION_FAILED: "Review activation recovery",
  APPLIED: "View upgrade status",
} as const;

function CurrentSubscription({ plan, context, onView, readOnly }: {
  plan: Plan;
  readOnly: boolean;
  context: SubscriptionContext | null;
  onView: (view?: BillingView) => void;
}) {
  const status = context?.status;
  const cycle = context?.cycle_ends_at ? Date.parse(context.cycle_ends_at) : NaN;
  const members = context?.billable_members;
  const change = context?.open_change;
  const canReviewRecovery = !readOnly && (!context || context.can_manage_billing);
  return (
    <section className="dashboard-panel workspace-section billing-summary">
      <div className="billing-summary-heading">
        <h2>{context ? "Current subscription" : "Sample workspace plan"}</h2>
        {status && (
          <span className="billing-summary-status">
            {status === "ACTIVE" ? "Active" : status === "PAST_DUE" ? "Payment overdue" : "Restricted"}
          </span>
        )}
      </div>
      <dl className="billing-summary-facts" data-sample={!context || undefined}>
        <div>
          <dt>Current plan</dt>
          <dd><span className="billing-summary-highlight">{plan.name}</span></dd>
        </div>
        <div>
          <dt>Unit price</dt>
          <dd>
            <span className="billing-summary-highlight">{vnd(plan.price)}</span>
            <span className="billing-summary-price-note">
              <span>Per billable member per month</span>
              <span>Excludes VAT</span>
            </span>
          </dd>
        </div>
        {context && (
          <>
            <div>
              <dt>Billable members</dt>
              <dd>{typeof members === "number" ? `${members} ${members === 1 ? "member" : "members"}` : "Unavailable"}</dd>
            </div>
            <div>
              <dt>Billing cycle ends</dt>
              <dd>
                {Number.isFinite(cycle) ? (
                  <time dateTime={context.cycle_ends_at}>{billingDate.format(cycle)}</time>
                ) : "Unavailable"}
              </dd>
            </div>
          </>
        )}
      </dl>
      {canReviewRecovery && <div className="billing-summary-footer">
        {change ? (
          <Action primary={change.status === "PAYMENT_FAILED" || change.status === "ACTIVATION_FAILED"}
            onClick={() => onView({ kind: "status", request: change.change_request_id })}>
            {changeLink[change.status]}
          </Action>
        ) : (
          <button className="dashboard-text-button" type="button"
            onClick={() => onView({ kind: "recovery" })}>
            Payment &amp; recovery details <ArrowRight size={15} aria-hidden="true" />
          </button>
        )}
      </div>}
    </section>
  );
}

const features: { label: string; value: (p: Plan) => string }[] = [
  { label: "Active projects", value: (p) => limitLabel(p.projects) },
  { label: "Client guest approvers", value: (p) => limitLabel(p.guests) },
  { label: "Storage", value: (p) => p.storageGB + " GB" },
  { label: "Maximum single file", value: (p) => p.fileSize },
  {
    label: "Automation runs / month",
    value: (p) => limitLabel(p.automationRuns),
  },
  { label: "Active automations", value: (p) => limitLabel(p.workflows) },
  { label: "Version history", value: (p) => p.versionDays + " days" },
  { label: "Integrations", value: (p) => limitLabel(p.integrations) },
  { label: "List, board, calendar", value: () => "Included" },
  {
    label: "Timeline & Gantt",
    value: (p) => (p.timeline ? "Included" : "—"),
  },
  {
    label: "Approval workflows",
    value: (p) => (p.approval ? "Included" : "—"),
  },
  { label: "Workflow automation", value: (p) => p.automation },
  { label: "Dashboard reporting", value: (p) => p.reporting },
  { label: "Developer API", value: (p) => p.api },
  {
    label: "Outbound webhooks",
    value: (p) => (p.webhooks ? "Included" : "—"),
  },
  { label: "Custom roles", value: (p) => (p.customRoles ? "Included" : "—") },
  { label: "Security audit log", value: (p) => p.auditDays + " days" },
  { label: "Data export", value: (p) => p.exportFormats.join(", ") },
  {
    label: "Support response target",
    value: (p) => p.supportHours + " hours",
  },
];

export function PlanPage({
  current,
  billing,
  view,
  onView,
  onRefresh,
  onHome,
  onGuests,
  readOnly = false,
}: {
  current: Plan;
  billing: BillingConnection;
  view?: BillingView;
  readOnly?: boolean;
  onView: (value?: BillingView) => void;
  onRefresh: () => void;
  onHome: () => void;
  onGuests: () => void;
}) {
  const back = () => onView();
  const context = billing.state === "ready" ? billing.context : null;
  if (billing.state === "sign-in") return <BillingSignIn />;
  if (
    billing.state === "loading" ||
    billing.state === "forbidden" ||
    billing.state === "error"
  ) {
    return (
      <div className="workspace-stack">
        <PageHeader
          title="Plans & usage"
          description="Manage your workspace subscription."
        />
        <section className="dashboard-panel workspace-section billing-unavailable content-empty">
          {billing.state === "loading" ? (
            <p role="status">Loading subscription and usage…</p>
          ) : (
            <>
              <h2>
                {billing.state === "forbidden"
                  ? "Workspace billing is restricted"
                  : "Unable to load plans"}
              </h2>
              <p>
                {billing.state === "forbidden"
                  ? "Workspace owners and billing admins can view billing details."
                  : "Try loading your workspace subscription again."}
              </p>
              {billing.state === "error" && (
                <Action onClick={() => onRefresh()}>Retry</Action>
              )}
              {billing.state === "forbidden" && <BillingSignOut />}
            </>
          )}
        </section>
      </div>
    );
  }
  if (context && !context.can_manage_billing && view) {
    return (
      <BillingUnavailable
        title="Workspace billing is restricted"
        detail="Workspace owners and billing admins can manage the subscription."
        onBack={back}
      />
    );
  }
  if (context && view?.kind === "status") {
    return (
      <UpgradeProgress
        id={view.request}
        onBack={back}
        onHome={onHome}
        onApplied={onRefresh}
      />
    );
  }
  if (view?.kind === "recovery") {
    return (
      <div className="workspace-stack">
        <PageHeader
          title="Payment recovery"
          description="Manage overdue workspace payments."
        />
        <BillingUnavailable
          title="Payment status unavailable"
          detail="Recurring invoice status and payment recovery are outside the current demo. For an upgrade in progress, use its payment or activation status."
          onBack={back}
        />
      </div>
    );
  }
  if (view?.kind === "review") {
    if (context && view.target === "TIER_PRO")
      return <UpgradeQuote context={context} onBack={back} />;
    const target = plans.find((plan) => plan.code === view.target)!;
    const transition = classifyPlanChange(current, target);
    if (transition === "UPGRADE") {
      return (
        <div className="workspace-stack">
          <PageHeader
            title={`Upgrade to ${target.name}`}
            description="Review pricing before you confirm."
          />
          <BillingUnavailable
            title="Upgrade quote unavailable"
            detail="The billing service is disconnected. A workspace quote is required to confirm this upgrade."
            onBack={back}
          />
        </div>
      );
    }
    if (transition === "DOWNGRADE")
      return (
        <DowngradePreview
          current={current}
          target={target}
          onBack={back}
          workspaceUsage={context ? context.usage : usage}
          sample={!context}
        />
      );
    return (
      <div className="workspace-stack">
        <PageHeader
          title="Review plan"
          description="Compare available workspace plans."
        />
        <BillingUnavailable
          title={`${target.name} is the sample workspace plan`}
          detail="Choose another plan to review."
          onBack={back}
        />
      </div>
    );
  }

  const measuredUsage = context ? context.usage : usage;
  const quotas = measuredUsage
    ? [
        {
          label: "Active projects",
          used: measuredUsage.projects,
          limit: current.projects,
          icon: Folder,
        },
        {
          label: "Guest approvers",
          used: measuredUsage.guests,
          limit: current.guests,
          icon: Users,
        },
        {
          label: "Storage",
          used: measuredUsage.storageGB,
          limit: current.storageGB,
          unit: " GB",
          icon: HardDrive,
        },
      ]
    : [];
  return (
    <div className="workspace-stack plans-page">
      <PageHeader title="Plans & usage"
        description={context ? "Manage your subscription and review workspace limits." : "Explore catalogue pricing and sample workspace usage."} />
      <CurrentSubscription plan={current} context={context} onView={onView} readOnly={readOnly} />
      <section className="dashboard-panel workspace-section">
        <div className="dashboard-panel-head">
          <PanelHeading icon={Layers3}>Workspace usage</PanelHeading>
          <Action onClick={onGuests}>View guest approvers</Action>
        </div>
        <div className="usage-cards">
          {quotas.map(({ label, icon: Icon, ...quota }) => (
            <article className="workspace-usage-card" key={label}>
              <h3>
                <Icon size={16} />
                {label}
              </h3>
              <Quota {...quota} />
            </article>
          ))}
        </div>
        {!measuredUsage && (
          <p className="muted">Usage is unavailable for this workspace.</p>
        )}
      </section>
      <section className="dashboard-panel workspace-section">
        <div className="dashboard-panel-head">
          <PanelHeading icon={Crown}>Compare plans</PanelHeading>
          <span className="small muted">Monthly · VND · excludes VAT</span>
        </div>
        <div className="workspace-plan-grid">
          {plans.map((plan) => {
            const selected = plan.code === current.code;
            const upgrade = plan.rank > current.rank;
            const blocked =
              context !== null &&
              (upgrade
                ? !context.can_upgrade
                : context.status !== "ACTIVE" || !!context.open_change);
            return (
              <article
                className={`workspace-plan ${selected ? "is-current" : ""}`}
                key={plan.code}
              >
                <div className="spread workspace-plan-name">
                  <h3>{plan.name}</h3>
                  {selected && (
                    <span className="client-badge sand">Current</span>
                  )}
                </div>
                <div className="workspace-plan-price">
                  <strong>{vnd(plan.price)}</strong>
                  <span>per billable member / month</span>
                </div>
                <ul className="workspace-plan-features">
                  <li>
                    <Check size={14} />
                    {limitLabel(plan.projects)} active projects
                  </li>
                  <li>
                    <Check size={14} />
                    {plan.guests} guest approvers
                  </li>
                  <li>
                    <Check size={14} />
                    {plan.storageGB} GB storage
                  </li>
                  <li>
                    <Check size={14} />
                    {plan.approval
                      ? "Approval workflows"
                      : "List, board and calendar views"}
                  </li>
                </ul>
                {!readOnly && !selected && (!context || context.can_manage_billing) && (
                  <Action
                    primary={upgrade}
                    disabled={blocked}
                    onClick={() => onView({ kind: "review", target: plan.code })}
                  >
                    {upgrade
                      ? blocked ? "Upgrade unavailable" : "Review upgrade"
                      : blocked ? "Downgrade unavailable" : "Review downgrade"}
                    {!selected &&
                      (upgrade ? (
                        <ArrowUpRight size={14} />
                      ) : (
                        <ArrowDownRight size={14} />
                      ))}
                  </Action>
                )}
              </article>
            );
          })}
        </div>
      </section>
      <section className="dashboard-panel workspace-section">
        <div className="dashboard-panel-head">
          <PanelHeading icon={ShieldCheck}>
            Full entitlement matrix
          </PanelHeading>
        </div>
        <div className="dashboard-table-wrap">
          <table className="dashboard-table plan-matrix">
            <thead>
              <tr>
                <th scope="col">Capability</th>
                {plans.map((plan) => (
                  <th scope="col" key={plan.code}>
                    {plan.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {features.map((feature) => (
                <tr key={feature.label}>
                  <th scope="row">{feature.label}</th>
                  {plans.map((plan) => (
                    <td key={plan.code}>{feature.value(plan)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="workspace-table-footnote">
          Guest approvers are non-billable.
        </p>
      </section>
      {context && <BillingSignOut />}
    </div>
  );
}

function BillingUnavailable({
  title,
  detail,
  onBack,
}: {
  title: string;
  detail: string;
  onBack: () => void;
}) {
  return (
    <section className="dashboard-panel content-empty billing-unavailable">
      <CircleAlert size={26} aria-hidden="true" />
      <h2>{title}</h2>
      <p>{detail}</p>
      <Action onClick={onBack}>
        <ArrowLeft size={14} /> Back to plans
      </Action>
    </section>
  );
}

function DowngradePreview({
  current,
  target,
  onBack,
  workspaceUsage,
  sample,
}: {
  current: Plan;
  target: Plan;
  onBack: () => void;
  workspaceUsage: SubscriptionContext["usage"];
  sample: boolean;
}) {
  const impacts = [
    {
      label: "Active projects",
      amount: workspaceUsage?.projects,
      limit: target.projects,
      unit: "",
    },
    {
      label: "Guest approvers",
      amount: workspaceUsage?.guests,
      limit: target.guests,
      unit: "",
    },
    {
      label: "Storage",
      amount: workspaceUsage?.storageGB,
      limit: target.storageGB,
      unit: " GB",
    },
    {
      label: "Automation runs / month",
      amount: sample ? usage.automationRuns : undefined,
      limit: target.automationRuns,
      unit: "",
    },
    {
      label: "Active automations",
      amount: sample ? usage.workflows : undefined,
      limit: target.workflows,
      unit: "",
    },
    {
      label: "Integrations",
      amount: sample ? usage.integrations : undefined,
      limit: target.integrations,
      unit: "",
    },
  ].map((impact) => ({
    ...impact,
    over:
      impact.amount !== undefined &&
      impact.limit !== null &&
      impact.amount > impact.limit,
  }));
  const overLimit = impacts.filter(({ over }) => over);
  return (
    <div className="workspace-stack">
      <PageHeader
        title="Review downgrade"
        description={`${current.name} → ${target.name} · ${sample ? "sample usage" : "workspace usage"}`}
      />
      {overLimit.length > 0 && (
        <div className="workspace-notice billing-warning">
          <CircleAlert size={17} aria-hidden="true" />
          <div>
            <strong>
              {sample ? "Sample usage" : "Workspace usage"} exceeds{" "}
              {target.name} limits
            </strong>
            <p>
              Existing data is retained. New activity above the plan limits
              would be restricted.
            </p>
          </div>
        </div>
      )}
      <section className="dashboard-panel workspace-section">
        <PanelHeading icon={Layers3}>Usage impact</PanelHeading>
        <div className="dashboard-table-wrap">
          <table className="dashboard-table plan-matrix">
            <thead>
              <tr>
                <th scope="col">Resource</th>
                <th scope="col">
                  {sample ? "Sample usage" : "Workspace usage"}
                </th>
                <th scope="col">{target.name} limit</th>
                <th scope="col">Impact</th>
              </tr>
            </thead>
            <tbody>
              {impacts.map(({ label, amount, limit, unit, over }) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  <td>
                    {amount === undefined ? "Unavailable" : amount + unit}
                  </td>
                  <td>{limit === null ? "Unlimited" : limit + unit}</td>
                  <td>
                    <StatusPill
                      tone={
                        amount === undefined ? "gray" : over ? "amber" : "green"
                      }
                    >
                      {amount === undefined
                        ? "Unavailable"
                        : over
                          ? "Over limit"
                          : "Within limit"}
                    </StatusPill>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="dashboard-panel workspace-section">
        <PanelHeading icon={ShieldCheck}>Feature changes</PanelHeading>
        <dl className="workspace-detail-properties">
          {features
            .slice(8)
            .filter(({ value }) => value(current) !== value(target))
            .map(({ label, value }) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>
                  {value(current)} →{" "}
                  {value(target) === "—" ? "Unavailable" : value(target)}
                </dd>
              </div>
            ))}
        </dl>
        <p className="muted">
          Scheduling requires a connected billing service and a verified cycle
          end.
        </p>
        <Action onClick={onBack}>
          <ArrowLeft size={14} /> Back to plans
        </Action>
      </section>
    </div>
  );
}
