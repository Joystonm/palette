import { randomUUID } from "node:crypto";
import type { Intent } from "./types.js";

export type PalateTicket = {
  id: string;
  task: string;
  intent: Intent;
  createdAt: number;
  expiresAt: number;
  recommended: string[];
  loaded: Set<string>;
  audits: number;
};

const TTL_MS = 2 * 60 * 60 * 1000;
const tickets = new Map<string, PalateTicket>();

function pruneExpired() {
  const now = Date.now();
  for (const [id, ticket] of tickets) {
    if (ticket.expiresAt < now) tickets.delete(id);
  }
}

export function createTicket(input: { task: string; intent: Intent; recommended: string[] }) {
  pruneExpired();
  const id = randomUUID();
  const now = Date.now();
  const ticket: PalateTicket = {
    id,
    task: input.task,
    intent: input.intent,
    createdAt: now,
    expiresAt: now + TTL_MS,
    recommended: input.recommended,
    loaded: new Set(),
    audits: 0,
  };
  tickets.set(id, ticket);
  return ticket;
}

export function getTicket(id: string | undefined) {
  if (!id) return null;
  const ticket = tickets.get(id.trim());
  if (!ticket) return null;
  if (ticket.expiresAt < Date.now()) {
    tickets.delete(ticket.id);
    return null;
  }
  return ticket;
}

export function requireTicket(id: string | undefined) {
  const ticket = getTicket(id);
  if (!ticket) {
    throw new Error(
      "PALATE PROTOCOL ERROR: missing, invalid, or expired ticket. Call palate_start with the current task before doing anything else.",
    );
  }
  return ticket;
}

export function markSkillLoaded(ticket: PalateTicket, slug: string) {
  ticket.loaded.add(slug);
}

export function recordAudit(ticket: PalateTicket) {
  ticket.audits += 1;
}
