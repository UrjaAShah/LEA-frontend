import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Formats a number as Indian currency with appropriate units (Cr/L/K)
 * @param value - The numeric value to format
 * @returns Formatted string with ₹ symbol and unit (Cr/L/K)
 */
export function formatCurrency(value: number): string {
  if (value >= 10000000) return `₹${(value / 10000000).toFixed(2)}Cr`;
  if (value >= 100000) return `₹${(value / 100000).toFixed(2)}L`;
  return `₹${(value / 1000).toFixed(2)}K`;
}
