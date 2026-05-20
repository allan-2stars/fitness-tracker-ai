import { type ClassValue, clsx } from "clsx";

// Simple cn utility without external dependencies
export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}
