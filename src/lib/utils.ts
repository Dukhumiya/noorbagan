import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// The design tokens added in src/styles.css, so a size is never mistaken for a colour.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ["display", "heading", "title", "body", "note"],
      shadow: ["rest", "soft", "float"],
      ease: ["spring", "calm"],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
