import type { Actor } from "./domain";

export const workspaceViews = [
  "dashboard", "enquiries", "customers", "quotations", "bookings", "operations",
  "settlements", "payments", "tasks", "notifications", "reports", "imports", "invoice-settings",
  "package-templates", "staff", "attendance",
] as const;

export type View = typeof workspaceViews[number];

const ownerPages: readonly View[] = ["imports", "invoice-settings", "package-templates", "staff"];
const operationsPages: readonly View[] = ["dashboard", "operations", "tasks", "notifications", "reports", "attendance"];

export function isRecordWorkspace(value: string): value is "bookings" | "operations" | "tasks" | "settlements" {
  return value === "bookings" || value === "operations" || value === "tasks" || value === "settlements";
}

export function canOpenWorkspace(role: Actor["role"], view: View) {
  if (role === "operations") return operationsPages.includes(view);
  if (role === "sales") return !ownerPages.includes(view);
  return role === "owner";
}
