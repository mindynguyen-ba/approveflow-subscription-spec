import {
  items,
  formatContentDate,
  type Client,
  type ClientId,
  type ContentItem,
} from "./fixtures";

export const clientArtwork = {
  lumi: "/client-dashboard/skincare.webp",
  maison: "/client-dashboard/maison.webp",
  daily: "/client-dashboard/daily.webp",
} satisfies Record<ClientId, string>;

export function campaignArtwork(client: ClientId, campaign: string) {
  return client === "lumi" && campaign === "Holiday Campaign"
    ? "/client-dashboard/holiday.webp"
    : clientArtwork[client];
}

// All dashboard metrics and dates are fictional portfolio fixtures.
export const quarter = {
  start: "2026-10-01",
  end: "2026-12-31",
  marker: "2026-11-01",
};

type CampaignStatus = "In Progress" | "On Track" | "Not Started";
type Tone = "rose" | "mint" | "lilac" | "sand";
export type Campaign = {
  name: string;
  title: string;
  type: string;
  start: string;
  end: string;
  tone: Tone;
  status: CampaignStatus;
  owner: string;
  summary: string;
  keyStrategy?: string;
};

const lumiCampaigns: Campaign[] = [
  {
    name: "Holiday Campaign",
    title: "Holiday Collection Launch",
    type: "Brand Campaign",
    start: "2026-10-01",
    end: "2026-11-30",
    tone: "rose",
    status: "In Progress",
    owner: "Mai",
    summary: "Celebrate the season with meaningful beauty.",
    keyStrategy:
      "Focus on user-generated content and influencer collaboration for the Holiday campaign.",
  },
  {
    name: "Always-on Content",
    title: "Skincare Routine Tips",
    type: "Always-on",
    start: "2026-10-15",
    end: "2026-11-30",
    tone: "mint",
    status: "On Track",
    owner: "Lan",
    summary: "Make everyday skincare feel approachable and considered.",
  },
  {
    name: "Brand Stories",
    title: "Brand Story – Episode 1",
    type: "Video Series",
    start: "2026-11-01",
    end: "2026-11-30",
    tone: "lilac",
    status: "On Track",
    owner: "Mai",
    summary: "Share the people and rituals behind Lumi Cosmetics.",
  },
  {
    name: "Product Launch",
    title: "Product How-to (Short)",
    type: "Short Video",
    start: "2026-11-15",
    end: "2026-12-20",
    tone: "sand",
    status: "Not Started",
    owner: "Tuan",
    summary: "Show one effective way to use the new collection.",
  },
];

const otherSchedules = [lumiCampaigns[0], lumiCampaigns[1]];

export function getRecordedCampaign(clientId: ClientId, name: string) {
  return clientId === "lumi"
    ? lumiCampaigns.find((campaign) => campaign.name === name)
    : undefined;
}

export function getCampaigns(client: Client): Campaign[] {
  if (client.id === "lumi") return lumiCampaigns;
  return client.campaigns.map((name, index) => {
    const { start, end, tone, status, owner } = otherSchedules[index];
    return {
      name,
      title: name,
      type: index === 0 ? "Brand Campaign" : "Always-on",
      start,
      end,
      tone,
      status,
      owner,
      summary: client.goal,
    };
  });
}

export const stakeholders = [
  { name: "Emma Carter", role: "Client Lead", portrait: 0 },
  { name: "David Kim", role: "Marketing Director", portrait: 1 },
  { name: "Sarah Nguyen", role: "Account Manager", portrait: 2 },
] as const;

export type DashboardProject = {
  name: string;
  campaign: string;
  format: string;
  period: string;
  status: CampaignStatus;
  portrait: number;
  item?: ContentItem;
};

export function getProjects(client: Client): DashboardProject[] {
  const projects = items.filter((item) => item.client === client.id);
  if (client.id === "lumi") {
    return [
      {
        name: "Holiday Collection",
        campaign: "Holiday Campaign",
        format: "Social Post, Reel, KV",
        period: "Oct 15 – Dec 20",
        status: "In Progress",
        portrait: 0,
        item: projects[0],
      },
      {
        name: "Skincare Routine",
        campaign: "Always-on Content",
        format: "Carousel, Story",
        period: "Nov 01 – Dec 31",
        status: "On Track",
        portrait: 2,
        item: projects[1],
      },
      {
        name: "Product Launch",
        campaign: "Product Launch",
        format: "Landing Page, Video",
        period: "Dec 01 – Dec 31",
        status: "Not Started",
        portrait: 0,
      },
    ];
  }
  return projects.map((item, index) => ({
    name: item.project,
    campaign: item.campaign,
    format: item.format,
    period: formatContentDate(item.due),
    status: item.status === "Draft" ? "Not Started" : "In Progress",
    portrait: index % stakeholders.length,
    item,
  }));
}

const shortDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

const dateWithYear = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

export function campaignPeriod(campaign: Campaign, includeYear = false) {
  const start = new Date(campaign.start);
  const end = new Date(campaign.end);
  if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || end < start)
    return "Dates unavailable";
  return (includeYear ? dateWithYear : shortDate).formatRange(start, end);
}
