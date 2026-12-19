import { toBanglaDigits } from "@/lib/bangla";

/** Rules for child profiles. A profile holds a nickname, an age band and a colour only. */
export const AGE_BANDS = ["1-3", "4-5", "6-8", "9-12"] as const;
export type AgeBand = (typeof AGE_BANDS)[number];

export const CHILD_COLORS = ["leaf", "sky", "sun", "rose", "lilac", "peach"] as const;
export type ChildColor = (typeof CHILD_COLORS)[number];

export const MAX_CHILDREN = 5;
export const NICKNAME_MAX_LENGTH = 20;

export interface Child {
  id: string;
  nickname: string;
  ageBand: AgeBand;
  color: ChildColor;
  createdAt: string;
  /** A lesson the parent chose, and the day it is for. Not part of what a child enters. */
  todayLessonId?: string | null;
  todayLessonDay?: string | null;
  /** False while the choice has not reached Supabase yet. */
  pickSynced?: boolean;
  pickUpdatedAt?: number | undefined;
}

export interface ChildInput {
  nickname: string;
  ageBand: AgeBand;
  color: ChildColor;
}

export function isAgeBand(value: unknown): value is AgeBand {
  return AGE_BANDS.some((band) => band === value);
}

export function isChildColor(value: unknown): value is ChildColor {
  return CHILD_COLORS.some((color) => color === value);
}

/** Trims the ends and squeezes inner spaces, the form in which a nickname is saved. */
export function cleanNickname(raw: string): string {
  return raw.trim().replace(/\s+/g, " ");
}

/** Counts letters the way the database does, so Bangla marks count too. */
export function nicknameLength(nickname: string): number {
  return [...nickname].length;
}

/** Cuts typed text down to the longest nickname allowed. */
export function limitNickname(raw: string): string {
  return [...raw].slice(0, NICKNAME_MAX_LENGTH).join("");
}

export function isNicknameValid(raw: string): boolean {
  const length = nicknameLength(cleanNickname(raw));
  return length >= 1 && length <= NICKNAME_MAX_LENGTH;
}

export function canAddChild(currentCount: number): boolean {
  return currentCount < MAX_CHILDREN;
}

export function ageBandLabel(band: AgeBand): string {
  return `${toBanglaDigits(band)} বছর`;
}

/** The CSS colour token of a profile colour. */
export function childColorVar(color: ChildColor): string {
  return `var(--child-${color})`;
}

/** three.js needs a plain colour value; these match the profile colour tokens. */
const CHILD_COLOR_HEX: Record<ChildColor, string> = {
  leaf: "#79bd65",
  sky: "#62b4d4",
  sun: "#e8b54c",
  rose: "#db8c91",
  lilac: "#b79bd4",
  peach: "#e7a07c",
};

export function childColorHex(color: ChildColor): string {
  return CHILD_COLOR_HEX[color];
}

/** The first colour no sibling uses yet, so new profiles are easy to tell apart. */
export function suggestColor(children: readonly Child[]): ChildColor {
  return CHILD_COLORS.find((color) => !children.some((child) => child.color === color)) ?? "leaf";
}

interface ChildRow {
  id: string;
  nickname: string;
  age_band: string;
  color: string;
  created_at: string;
  today_lesson_id?: string | null;
  today_lesson_day?: string | null;
}

/** Turns a database row into a profile; unknown values fall back to safe ones. */
export function toChild(row: ChildRow): Child {
  return {
    id: row.id,
    nickname: row.nickname,
    ageBand: isAgeBand(row.age_band) ? row.age_band : "4-5",
    color: isChildColor(row.color) ? row.color : "leaf",
    createdAt: row.created_at,
    todayLessonId: row.today_lesson_id ?? null,
    todayLessonDay: row.today_lesson_day ?? null,
    pickSynced: true,
  };
}

/** A lesson choice made on this device and not sent yet wins over the copy from Supabase. */
export function keepUnsentPick(local: Child | undefined, remote: Child): Child {
  if (!local || local.pickSynced !== false) return remote;
  return {
    ...remote,
    todayLessonId: local.todayLessonId ?? null,
    todayLessonDay: local.todayLessonDay ?? null,
    pickSynced: false,
    pickUpdatedAt: local.pickUpdatedAt,
  };
}
