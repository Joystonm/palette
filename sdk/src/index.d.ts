export const DEFAULT_ENDPOINT: string;

export type PaletteIntent =
  | "design"
  | "code"
  | "writing"
  | "motion"
  | "research"
  | "security"
  | "workflow"
  | "general";

export interface PaletteOptions {
  endpoint?: string;
  clientName?: string;
  clientVersion?: string;
}

export interface PalettePrepareOptions {
  intent?: PaletteIntent;
  category?: string;
  domain?: string;
  limit?: number;
  maxSkills?: number;
  maxChars?: number;
  requireSkill?: boolean;
  onSkillError?: (error: unknown, candidate: unknown) => void;
}

export interface PaletteSkill {
  slug: string;
  name: string;
  summary?: string;
  instructions: string;
}

export interface PalettePrepared {
  task: string;
  intent: PaletteIntent;
  runId: string;
  plan: Array<{ step: number; slug: string; name: string; role: string; category?: string; domain?: string }>;
  confidence: string | null;
  strategy: string | null;
  recommendation: Record<string, unknown>;
  skills: PaletteSkill[];
  loadedSlugs: string[];
  systemPrompt: string;
}

export interface PaletteApplication {
  slug: string;
  applied: string;
}

export interface PaletteAudit {
  passed: boolean;
  status: string;
  critical_issues: string[];
  quality_warnings?: string[];
  applications?: Array<{ slug: string; status: string; overlap?: number }>;
  [key: string]: unknown;
}

export interface PaletteRunContext {
  task: string;
  prepared: PalettePrepared;
  messages: Array<{ role: string; content: string }>;
  systemPrompt: string;
}

export interface PaletteRunOptions extends PalettePrepareOptions {
  system?: string;
  history?: Array<{ role: string; content: string }>;
  throwOnAuditFailure?: boolean;
  applications?:
    | PaletteApplication[]
    | ((context: { result: unknown; prepared: PalettePrepared; draft: string }) => PaletteApplication[]);
}

export interface PaletteRunResult {
  result: unknown;
  audit: PaletteAudit;
  prepared: PalettePrepared;
  messages: Array<{ role: string; content: string }>;
}

export class PaletteError extends Error {
  details: Record<string, unknown>;
}

export class PaletteAuditError extends PaletteError {
  audit: PaletteAudit;
}

export class Palette {
  constructor(options?: PaletteOptions);
  connect(): Promise<unknown>;
  close(): Promise<void>;
  start(task: string, options?: PalettePrepareOptions): Promise<Record<string, unknown>>;
  loadSkill(slug: string, options?: { maxChars?: number; runId?: string }): Promise<Record<string, unknown>>;
  search(
    query: string,
    options?: { category?: string; limit?: number },
  ): Promise<Record<string, unknown>>;
  audit(
    draft: string,
    loadedSkills: string[],
    runId?: string,
    applications?: PaletteApplication[],
  ): Promise<PaletteAudit>;
  prepare(task: string, options?: PalettePrepareOptions): Promise<PalettePrepared>;
  buildSystemPrompt(input: {
    recommendation: Record<string, unknown>;
    skills: PaletteSkill[];
  }): string;
  buildMessages(
    prepared: PalettePrepared,
    options?: { system?: string; history?: Array<{ role: string; content: string }> },
  ): Array<{ role: string; content: string }>;
  run(
    task: string,
    modelCall: (context: PaletteRunContext) => Promise<unknown> | unknown,
    options?: PaletteRunOptions,
  ): Promise<PaletteRunResult>;
}
