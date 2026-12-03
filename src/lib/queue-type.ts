import type { QueueType } from "@/db/schema";

/** Queue type names as shown on a row ("Pop-up") and on the filter pills ("Pop-ups"). */
export const QUEUE_TYPES: { type: QueueType; one: string; many: string }[] = [
  { type: "pop_up", one: "Pop-up", many: "Pop-ups" },
  { type: "drop", one: "Drop", many: "Drops" },
  { type: "signing", one: "Signing", many: "Signings" },
  { type: "meet_greet", one: "Meet & greet", many: "Meet & greets" },
  { type: "food", one: "Food", many: "Food" },
  { type: "talk", one: "Talk", many: "Talks" },
];

export function typeLabel(type: QueueType): string {
  return QUEUE_TYPES.find((t) => t.type === type)!.one;
}
