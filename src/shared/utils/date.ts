import { z } from "zod";
import type { IsoDateOnly } from "../types/api.contracts";

export const APP_TIMEZONE = "America/Sao_Paulo";

const ISO_DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function getTodayIsoDate(now = new Date()): IsoDateOnly {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function getStartOfTodayUtc(now = new Date()): Date {
  return new Date(`${getTodayIsoDate(now)}T00:00:00.000Z`);
}

export function parseIsoDateOnly(value: string): Date | null {
  if (!ISO_DATE_ONLY_REGEX.test(value)) {
    return null;
  }

  const [yearStr, monthStr, dayStr] = value.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return date;
}

export function parseIsoDateOnlyOrThrow(value: string): Date {
  const parsed = parseIsoDateOnly(value);
  if (!parsed) {
    throw new Error(`Data inválida (esperado YYYY-MM-DD): ${value}`);
  }
  return parsed;
}

export function isValidIsoDateOnly(value: string): boolean {
  return parseIsoDateOnly(value) !== null;
}

export function toIsoDateOnly(value: Date | IsoDateOnly): IsoDateOnly {
  if (typeof value === "string") {
    if (!isValidIsoDateOnly(value)) {
      throw new Error(`Data inválida (esperado YYYY-MM-DD): ${value}`);
    }
    return value;
  }
  return value.toISOString().slice(0, 10);
}

export function isDateOnlyExpired(
  value: Date | IsoDateOnly | null | undefined,
  now = new Date()
): boolean {
  if (!value) {
    return false;
  }
  return toIsoDateOnly(value) < getTodayIsoDate(now);
}

export function isDateOnlyAfterToday(value: Date | IsoDateOnly, now = new Date()): boolean {
  return toIsoDateOnly(value) > getTodayIsoDate(now);
}

export function isoDateOnlyStringSchema(message = "Data inválida (use o formato YYYY-MM-DD)") {
  return z.string().refine(isValidIsoDateOnly, message);
}

export function isoDateOnlyToDateSchema(message = "Data inválida (use o formato YYYY-MM-DD)") {
  return z
    .string()
    .refine(isValidIsoDateOnly, message)
    .transform((val) => parseIsoDateOnlyOrThrow(val));
}
