import type { ReferenceDestinationKind, ReferencePlatform } from "@/lib/types";

export type ReferenceTemplateValues = {
  name: string;
  slug: string;
  platform: ReferencePlatform;
  destinationKind: ReferenceDestinationKind;
  destination: string;
  description: string;
  privacyUrl: string;
  ctaPlatform: "whatsapp" | "messenger" | "";
  ctaDestination: string;
  ctaLabel: string;
  iconCount: number;
};

export type ReferenceTemplate = {
  id: string;
  title: string;
  summary: string;
  accent: string;
  values: ReferenceTemplateValues;
};

export const referenceTemplates = [
  {
    id: "whatsapp-number",
    title: "WhatsApp contact",
    summary: "A direct WhatsApp number page with a repeated icon grid.",
    accent: "#128c7e",
    values: {
      name: "Harbor & Hearth Café",
      slug: "harbor-hearth-cafe",
      platform: "whatsapp",
      destinationKind: "number",
      destination: "+1 202 555 0142",
      description: "",
      privacyUrl: "",
      ctaPlatform: "",
      ctaDestination: "",
      ctaLabel: "",
      iconCount: 12,
    },
  },
  {
    id: "messenger-profile",
    title: "Messenger support",
    summary: "A Messenger profile page for customer questions and support.",
    accent: "#0866ff",
    values: {
      name: "Northstar Customer Care",
      slug: "northstar-customer-care",
      platform: "messenger",
      destinationKind: "profile",
      destination: "https://m.me/example.support",
      description: "",
      privacyUrl: "",
      ctaPlatform: "",
      ctaDestination: "",
      ctaLabel: "",
      iconCount: 12,
    },
  },
  {
    id: "custom-website",
    title: "Custom website link",
    summary: "A flexible link page for a website, offer, or campaign URL.",
    accent: "#334155",
    values: {
      name: "Willow Lane Summer Collection",
      slug: "willow-lane-summer-collection",
      platform: "custom",
      destinationKind: "custom",
      destination: "https://example.com/offer",
      description: "",
      privacyUrl: "",
      ctaPlatform: "",
      ctaDestination: "",
      ctaLabel: "",
      iconCount: 12,
    },
  },
  {
    id: "lead-form",
    title: "Lead capture form",
    summary: "Collect a name and WhatsApp number with a clear consent and privacy link.",
    accent: "#7c3aed",
    values: {
      name: "Juniper Home Services Enquiry",
      slug: "juniper-home-services-enquiry",
      platform: "lead_form",
      destinationKind: "lead_form",
      destination: "",
      description: "Interested in services from Juniper Home Services? Leave your name and WhatsApp number and our team will contact you to discuss your request and next steps.",
      privacyUrl: "https://example.com/privacy",
      ctaPlatform: "",
      ctaDestination: "",
      ctaLabel: "",
      iconCount: 12,
    },
  },
  {
    id: "business-information",
    title: "Business information page",
    summary: "Explain a business or offer, then invite visitors to message you.",
    accent: "#0f766e",
    values: {
      name: "Cedar Grove Market",
      slug: "cedar-grove-market",
      platform: "business_info",
      destinationKind: "business_info",
      destination: "",
      description: "Cedar Grove Market is a neighborhood grocery and pantry shop with seasonal produce and everyday essentials. Message our team for opening hours, product availability, or help choosing items for your next meal.",
      privacyUrl: "",
      ctaPlatform: "whatsapp",
      ctaDestination: "+1 202 555 0142",
      ctaLabel: "Ask us on WhatsApp",
      iconCount: 12,
    },
  },
] as const satisfies readonly ReferenceTemplate[];
