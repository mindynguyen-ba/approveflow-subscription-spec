// Fictional portfolio examples. Not production/customer data.
export const clients = [
  {
    id: "lumi",
    name: "Lumi Cosmetics",
    initials: "LC",
    sector: "Beauty & skincare",
    color: "#b9a087",
    tagline: "Natural beauty. Confident you.",
    goal: "Increase brand awareness and product trial",
    audience: "Gen Z & young millennials",
    message: "Small rituals, lasting confidence",
    pillars: ["Education", "Brand stories", "Product discovery"],
    campaigns: ["Holiday Campaign", "Always-on Content"],
  },
  {
    id: "maison",
    name: "Maison Living",
    initials: "ML",
    sector: "Home & lifestyle",
    color: "#a5b3a1",
    tagline: "Make everyday feel considered.",
    goal: "Build interest in the new collection",
    audience: "Design-conscious homeowners",
    message: "Everyday spaces, thoughtfully made",
    pillars: ["Inspiration", "Product stories", "Styling tips"],
    campaigns: ["Product Launch", "Winter Living"],
  },
  {
    id: "daily",
    name: "The Daily",
    initials: "TD",
    sector: "Lifestyle media",
    color: "#aeb8cb",
    tagline: "Make room for the everyday.",
    goal: "Grow audience engagement",
    audience: "Young urban professionals",
    message: "Stories worth a moment",
    pillars: ["Editorial", "Community", "Discovery"],
    campaigns: ["Brand Awareness", "December Editorial"],
  },
] as const;
export type Client = (typeof clients)[number];
export type ClientId = Client["id"];
export type ContentStatus =
  | "Draft"
  | "In review"
  | "Approved"
  | "Changes requested";
export type ContentItem = {
  id: string;
  title: string;
  client: ClientId;
  campaign: string;
  project: string;
  format: string;
  channel: string;
  status: ContentStatus;
  due: string;
  owner: string;
  brief: string;
};
export const items: ContentItem[] = [
  {
    id: "1",
    title: "Holiday collection teaser",
    client: "lumi",
    campaign: "Holiday Campaign",
    project: "Holiday Collection",
    format: "Reel",
    channel: "Instagram",
    status: "In review",
    due: "2026-12-20",
    owner: "MN",
    brief:
      "Introduce the limited-edition holiday collection with warm lighting, tactile details and a concise product reveal.",
  },
  {
    id: "2",
    title: "Skincare routine tips",
    client: "lumi",
    campaign: "Always-on Content",
    project: "Skincare Routine",
    format: "Carousel",
    channel: "Instagram",
    status: "Draft",
    due: "2026-12-22",
    owner: "AN",
    brief:
      "Share a simple morning routine built around the client's education content pillar.",
  },
  {
    id: "3",
    title: "New collection launch KV",
    client: "maison",
    campaign: "Product Launch",
    project: "Collection Launch",
    format: "Key visual",
    channel: "Facebook",
    status: "Approved",
    due: "2026-12-18",
    owner: "TN",
    brief:
      "Highlight the materials and design of the new collection in a clean editorial layout.",
  },
  {
    id: "4",
    title: "Brand story — Episode 1",
    client: "daily",
    campaign: "Brand Awareness",
    project: "Brand Stories",
    format: "Video",
    channel: "YouTube",
    status: "In review",
    due: "2026-12-21",
    owner: "MN",
    brief: "Introduce the people behind a small everyday ritual.",
  },
  {
    id: "5",
    title: "December editorial",
    client: "daily",
    campaign: "December Editorial",
    project: "Monthly Stories",
    format: "Article",
    channel: "Website",
    status: "Draft",
    due: "2026-12-27",
    owner: "AN",
    brief: "Develop an editorial about considered ways to close out the year.",
  },
  {
    id: "6",
    title: "Product how-to",
    client: "maison",
    campaign: "Winter Living",
    project: "Winter Styling",
    format: "Short video",
    channel: "TikTok",
    status: "Changes requested",
    due: "2026-12-23",
    owner: "TN",
    brief:
      "Demonstrate one practical styling idea and incorporate the client's feedback.",
  },
];
export const statuses: ContentStatus[] = [
  "Draft",
  "In review",
  "Changes requested",
  "Approved",
];
export const usage = {
  projects: 18,
  guests: 8,
  storageGB: 21,
  automationRuns: 480,
  workflows: 6,
  integrations: 2,
};

const shortContentDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

export const formatContentDate = (date: string) =>
  shortContentDate.format(new Date(date));
