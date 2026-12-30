export type SkillMeta = {
  id: string;
  slug: string;
  name: string;
  summary: string;
  description: string;
  category: string;
  domain: string;
  niche: string | null;
  link: string | null;
  installCommand: string | null;
  tags: string[];
  hasFullSkill: boolean;
  contentStatus: string;
  downloadUrl?: string;
};

export type SkillDocument = {
  skill: SkillMeta;
  content: string;
  source: "supabase" | "local";
};

export type CatalogSnapshot = {
  skills: SkillMeta[];
  source: "supabase" | "local";
  fetchedAt: number;
};

export type Intent = "design" | "code" | "writing" | "motion" | "research" | "security" | "workflow" | "general";

export const INTENTS: Intent[] = ["design", "code", "writing", "motion", "research", "security", "workflow", "general"];

export type RankedSkill = SkillMeta & {
  score: number;
  matchedTerms: string[];
  why: string;
};
