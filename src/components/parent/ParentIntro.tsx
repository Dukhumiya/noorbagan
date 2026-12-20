import { MoonStar, Sprout, Target } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const SEEN_KEY = "nb:parent-intro-seen";

function hasSeenIntro(): boolean {
  try {
    return localStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return true;
  }
}

const CARDS = [
  {
    icon: Sprout,
    title: "সব পাঠ খোলা",
    text: "হোমে একটি পাঠ “আজকের পাঠ” হিসেবে সুপারিশ হয়, তবে “সব খেলা” থেকে শিশু যেকোনো পাঠ খেলতে পারে। সময়ের সীমা “সুস্থ ব্যবহার” অংশে ঠিক করুন।",
  },
  {
    icon: Target,
    title: "বাস্তব জীবনের mission",
    text: "পাঠের শেষে শিশু ফোন রেখে একটি সত্যিকারের কাজ করে। আপনি “অগ্রগতি” থেকে নিশ্চিত করলে বাগানে সোনালি আভা আসে।",
  },
  {
    icon: MoonStar,
    title: "খাওয়ার সময়ের rest mode",
    text: "খাওয়ার আগে ছোট্ট শেখা, তারপর পর্দা শান্ত ও অন্ধকার হয়। খাওয়া শেষে আপনি ২ সেকেন্ড চেপে ধরে শেষ করেন।",
  },
] as const;

/** Shown to a parent the first time they open the Parent Area: how the app works. */
export function ParentIntro() {
  const [open, setOpen] = useState(() => !hasSeenIntro());
  if (!open) return null;

  const close = () => {
    try {
      localStorage.setItem(SEEN_KEY, "1");
    } catch {
      // Private mode: the intro may show again, which is harmless.
    }
    setOpen(false);
  };

  return (
    <section
      aria-labelledby="intro-heading"
      data-testid="parent-intro"
      className="flex flex-col gap-3"
    >
      <h2 id="intro-heading" className="text-title font-bold">
        কীভাবে কাজ করে
      </h2>
      <ol className="flex flex-col gap-3">
        {CARDS.map(({ icon: Icon, title, text }) => (
          <li key={title}>
            <Card className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-4 p-4">
              <span className="flex size-14 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
                <Icon className="size-7" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-xl font-bold">{title}</span>
                <span className="mt-1 block text-note text-muted-foreground">{text}</span>
              </span>
            </Card>
          </li>
        ))}
      </ol>
      <Button type="button" size="parent" onClick={close}>
        বুঝেছি
      </Button>
    </section>
  );
}
