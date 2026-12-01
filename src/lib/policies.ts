import "server-only";
import { db } from "./db";
import { POLICIES_EN } from "@/content/policies-en";

export const POLICY_SLUGS = ["privacy", "terms", "refund", "delivery"] as const;
export type PolicySlug = (typeof POLICY_SLUGS)[number];

const HEADINGS: Record<PolicySlug, string> = {
  refund: "Refund & Cancellation Policy",
  delivery: "Delivery & Shipping Policy",
  privacy: "Privacy Policy",
  terms: "Terms & Conditions",
};

/** Policy text: an admin-edited version from settings wins, otherwise the text imported from the old site. */
export async function getPolicy(slug: PolicySlug, locale: string) {
  const row = await db.setting.findUnique({ where: { key: `policy.${slug}` } });
  const edited = row?.value as Record<string, string> | undefined;
  if (edited?.[locale]) return edited[locale];
  if (edited?.en) return edited.en;
  const sections = POLICIES_EN.split(/^## /m).slice(1);
  const section = sections.find((s) => s.startsWith(HEADINGS[slug]));
  return section ? section.slice(HEADINGS[slug].length).trim() : "";
}
