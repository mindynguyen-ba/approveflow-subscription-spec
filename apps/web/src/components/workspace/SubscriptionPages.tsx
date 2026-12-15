"use client";

import { useState } from "react";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CircleAlert,
  CreditCard,
  Crown,
  Folder,
  HardDrive,
  Layers3,
  ShieldCheck,
  Users,
  Workflow,
  Zap,
  Check,
} from "lucide-react";
import {
  plans,
  classifyPlanChange,
  limitLabel,
  vnd,
  type Plan,
  type PlanCode,
} from "../../lib/entitlements/catalogue";
import { usage } from "../../lib/demo/fixtures";
import {
  Action,
  DetailPanel,
  PageHeader,
  PanelHeading,
  Quota,
  StatusPill,
} from "./WorkspaceUI";

const repo =
  "https://github.com/mindynguyen-ba/approveflow-subscription-spec/blob/main/";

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

export function PlanPage({ current }: { current: Plan }) {
  const [target, setTarget] = useState<PlanCode | null>(null);
  const candidate = plans.find((plan) => plan.code === target);
  const transition = candidate ? classifyPlanChange(current, candidate) : null;
  const quotas = [
    {
      label: "Active projects",
      used: usage.projects,
      limit: current.projects,
      icon: Folder,
    },
    {
      label: "Guest approvers",
      used: usage.guests,
      limit: current.guests,
      icon: Users,
    },
    {
      label: "Storage",
      used: usage.storageGB,
      limit: current.storageGB,
      unit: " GB",
      icon: HardDrive,
    },
  ];
  const planIcons = [Layers3, Crown, Zap];
  const descriptions = [
    "Small teams getting started.",
    "Growing teams with multiple projects.",
    "Advanced automation and governance.",
  ];

  return (
    <div className="workspace-stack">
      <PageHeader
        icon={CreditCard}
        title="Plans & usage"
        description="View workspace limits and compare subscription plans."
      >
        <StatusPill tone="green">
          {current.name} · sample current plan
        </StatusPill>
      </PageHeader>
      <div className="workspace-notice">
        <CircleAlert size={16} />
        <p>
          Read-only catalogue preview. Usage is sample data. Billing and
          entitlement activation require backend integration.
        </p>
      </div>
      <section className="dashboard-panel workspace-section">
        <div className="dashboard-panel-head">
          <PanelHeading icon={Layers3}>Workspace usage</PanelHeading>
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
      </section>
      <section className="dashboard-panel workspace-section">
        <div className="dashboard-panel-head">
          <PanelHeading icon={Crown}>Compare plans</PanelHeading>
          <span className="small muted">Monthly · VND · excludes VAT</span>
        </div>
        <div className="workspace-plan-grid">
          {plans.map((plan, index) => {
            const selected = plan.code === current.code;
            const upgrade = plan.rank > current.rank;
            const Icon = planIcons[index];
            return (
              <article
                className={`workspace-plan ${selected ? "is-current" : ""}`}
                key={plan.code}
              >
                <div className="spread workspace-plan-name">
                  <h3>
                    <span className="workspace-metric-icon">
                      <Icon size={18} />
                    </span>
                    {plan.name}
                  </h3>
                  {selected && (
                    <span className="client-badge sand">Current</span>
                  )}
                </div>
                <div className="workspace-plan-price">
                  <strong>{vnd(plan.price)}</strong>
                  <span>per active member / month</span>
                </div>
                <p className="workspace-plan-description">
                  {descriptions[index]}
                </p>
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
                <Action
                  primary={upgrade}
                  disabled={selected}
                  onClick={() => setTarget(plan.code)}
                >
                  {selected
                    ? "Current plan"
                    : upgrade
                      ? "Review upgrade"
                      : "Review downgrade"}
                  {!selected &&
                    (upgrade ? (
                      <ArrowUpRight size={14} />
                    ) : (
                      <ArrowDownRight size={14} />
                    ))}
                </Action>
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
          Guest approvers are non-billable.{" "}
          <a
            className="rule-link"
            href={repo + "docs/01-business-context/plan-catalogue.md"}
            target="_blank"
            rel="noreferrer"
          >
            Plan Catalogue
          </a>
        </p>
      </section>
      {candidate && (
        <DetailPanel label="Plan review" onClose={() => setTarget(null)}>
          <div className="workspace-detail-title">
            <span className="workspace-metric-icon">
              <Crown size={18} />
            </span>
            <h2>
              {current.name} → {candidate.name}
            </h2>
          </div>
          <p className="workspace-detail-copy">
            {transition === "UPGRADE"
              ? "Immediate only after verified payment and successful entitlement activation. An authoritative Billing System quote is required."
              : "Scheduled at the billing-cycle boundary. Existing data is preserved and new over-quota activity is restricted."}
          </p>
          <section className="dashboard-panel detail-preview">
            <h3>Project quota impact</h3>
            <p>
              {candidate.projects !== null &&
              usage.projects > candidate.projects
                ? `Sample usage: ${usage.projects} projects exceeds the target cap of ${candidate.projects}. No existing projects are deleted.`
                : `Target project quota: ${limitLabel(candidate.projects)}. This preview does not change the subscription.`}
            </p>
          </section>
          <p className="workspace-detail-footnote">
            Read-only preview · no SCR created · no payment made
          </p>
        </DetailPanel>
      )}
    </div>
  );
}

const journeys = [
  {
    title: "Self-service upgrade",
    stories: "US-01 – US-03",
    icon: ArrowUpRight,
    steps: [
      "Subscription context",
      "Quote",
      "Payment callback",
      "Entitlement activation",
    ],
    path: "US-03-confirm-pay-activate.md",
  },
  {
    title: "Scheduled downgrade",
    stories: "US-04 – US-05",
    icon: ArrowDownRight,
    steps: ["Quota impact", "Schedule or cancel", "Cycle-end revalidation"],
    path: "US-04-schedule-execute-downgrade.md",
  },
  {
    title: "Payment failure recovery",
    stories: "US-06",
    icon: ShieldCheck,
    steps: ["Recurring failure", "Grace period", "Restriction", "Restore"],
    path: "US-06-payment-failure-recovery.md",
  },
] as const;

export function Explorer() {
  return (
    <div className="workspace-stack">
      <PageHeader
        icon={Workflow}
        title="System Explorer"
        description="Follow the subscription journeys and open their baseline specifications."
      >
        <span className="client-badge gray">Specification view</span>
      </PageHeader>
      <div className="workspace-notice">
        <CircleAlert size={16} />
        <p>
          No runtime trace or AI response is fabricated. This view shows the
          baseline journey definitions.
        </p>
      </div>
      <section className="dashboard-panel workspace-section">
        <div className="dashboard-panel-head">
          <PanelHeading icon={Workflow}>Subscription journeys</PanelHeading>
        </div>
        <div className="journey-list">
          {journeys.map(({ title, stories, steps, icon: Icon, path }) => (
            <article className="journey-card" key={title}>
              <div className="journey-heading">
                <span className="workspace-metric-icon">
                  <Icon size={20} />
                </span>
                <div>
                  <h3>{title}</h3>
                  <span className="client-badge sand">{stories}</span>
                </div>
              </div>
              <ol className="journey-steps" aria-label={`${title} steps`}>
                {steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
              <a
                className="dashboard-action"
                href={repo + "spec-cards/" + path}
                target="_blank"
                rel="noreferrer"
              >
                Read baseline specification <ArrowUpRight size={13} />
              </a>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
