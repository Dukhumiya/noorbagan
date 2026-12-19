import { BookOpen, Droplet, Ear, Footprints, Hand, Heart, Moon, Sun, type LucideIcon } from "lucide-react";

/** Simple pictures an answer can show, by the name used in a lesson file. */
const PICTURES: Record<string, LucideIcon> = {
  hand: Hand,
  foot: Footprints,
  ear: Ear,
  moon: Moon,
  sun: Sun,
  droplet: Droplet,
  book: BookOpen,
  heart: Heart,
};

export function getPicture(name: string | undefined): LucideIcon | undefined {
  return name !== undefined && Object.hasOwn(PICTURES, name) ? PICTURES[name] : undefined;
}
