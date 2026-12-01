import type { PageData } from "./types";

export const newsletterPage: PageData = {
  eyebrow: "Community",
  title: "Newsletter",
  lead: [
    "Occasional updates on PyPSA releases, events and the community. We only email when there is something to say.",
  ],
  sections: [],
};

export const newsletterConfirmedPage: PageData = {
  eyebrow: "Newsletter",
  title: "You're subscribed",
  lead: ["Thank you, your subscription is confirmed."],
  sections: [
    {
      id: "next",
      heading: "What next",
      items: [
        [{ label: "Back to the home page", href: "/" }],
        [{ label: "Browse upcoming events", href: "/events" }],
      ],
    },
  ],
};
