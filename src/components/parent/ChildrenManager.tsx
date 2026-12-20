import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { ChildAvatar } from "@/components/ChildAvatar";
import { FriendlyState } from "@/components/FriendlyState";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { toBanglaDigits } from "@/lib/bangla";
import {
  AGE_BANDS,
  ageBandLabel,
  canAddChild,
  CHILD_COLORS,
  childColorVar,
  isNicknameValid,
  limitNickname,
  MAX_CHILDREN,
  suggestColor,
  type AgeBand,
  type Child,
  type ChildColor,
} from "@/lib/family/child-rules";
import { addChild, deleteChild, updateChild, type SaveResult } from "@/lib/family/family-store";
import { useFamily } from "@/lib/family/use-family";
import { useOnline } from "@/lib/use-online";

interface Draft {
  /** null while adding a new child. */
  id: string | null;
  nickname: string;
  ageBand: AgeBand;
  color: ChildColor;
}

const COLOR_NAMES: Record<ChildColor, string> = {
  leaf: "সবুজ",
  sky: "নীল",
  sun: "হলুদ",
  rose: "গোলাপি",
  lilac: "বেগুনি",
  peach: "কমলা",
};

/** Adding, changing and deleting a child need the internet; this is never shown as an error. */
const OFFLINE_REASON = "ইন্টারনেট এলে করা যাবে";

function failureText(result: SaveResult): string {
  if (result.ok) return "";
  switch (result.reason) {
    case "offline":
      return OFFLINE_REASON;
    case "limit":
      return `সর্বোচ্চ ${toBanglaDigits(MAX_CHILDREN)} জন শিশু যোগ করা যায়।`;
    case "invalid":
      return "একটি ডাকনাম লিখুন।";
    case "signed-out":
      return "আবার sign in করুন।";
    default:
      return "Save হয়নি। আবার চেষ্টা করুন।";
  }
}

/** Parent Area → "শিশুর profile": add, edit and delete up to five children. */
export function ChildrenManager() {
  const { children } = useFamily();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [toDelete, setToDelete] = useState<Child | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const online = useOnline();
  const calm = error === OFFLINE_REASON;
  const errorClass = calm ? "text-muted-foreground" : "text-destructive";

  const startAdding = () => {
    setError("");
    setDraft({ id: null, nickname: "", ageBand: "4-5", color: suggestColor(children) });
  };
  const startEditing = (child: Child) => {
    setError("");
    setDraft({ id: child.id, nickname: child.nickname, ageBand: child.ageBand, color: child.color });
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!draft || busy) return;
    setBusy(true);
    const input = { nickname: draft.nickname, ageBand: draft.ageBand, color: draft.color };
    const result = draft.id === null ? await addChild(input) : await updateChild(draft.id, input);
    setBusy(false);
    if (result.ok) {
      setDraft(null);
      toast("Profile সংরক্ষণ হয়েছে");
    }
    setError(failureText(result));
  };

  const confirmDelete = async () => {
    if (!toDelete || busy) return;
    setBusy(true);
    const result = await deleteChild(toDelete.id);
    setBusy(false);
    setToDelete(null);
    if (result.ok) toast("Profile মুছে ফেলা হয়েছে");
    setError(failureText(result));
  };

  return (
    <Card asChild className="p-5">
      <section aria-labelledby="children-heading">
        <h2 id="children-heading" className="text-title font-bold">
          শিশুর profile
        </h2>
        <p className="mt-1 text-note text-muted-foreground">
          শুধু ডাকনাম, বয়স ও রং রাখা হয়। সর্বোচ্চ {toBanglaDigits(MAX_CHILDREN)} জন।
        </p>

        {children.length === 0 ? (
          <FriendlyState
            className="mt-5"
            title="এখনো কোনো শিশু নেই"
            note="প্রথম শিশুকে যোগ করুন। সে নিজের রং ও ডাকনাম দেখে বাগানে ঢুকবে।"
          />
        ) : (
          <ul className="mt-4 flex flex-col gap-3">
            {children.map((child) => (
              <li
                key={child.id}
                className="grid grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-3 rounded-2xl bg-muted p-3"
              >
                <ChildAvatar color={child.color} className="size-16" />
                <span className="min-w-0">
                  <span className="block truncate text-xl font-semibold">{child.nickname}</span>
                  <span className="block text-note text-muted-foreground">
                    {ageBandLabel(child.ageBand)}
                  </span>
                </span>
                <Button
                  type="button"
                  variant="soft"
                  size="round"
                  aria-label={`${child.nickname} বদলান`}
                  onClick={() => startEditing(child)}
                  disabled={!online}
                  className="[&_svg]:size-6"
                >
                  <Pencil aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="soft"
                  size="round"
                  aria-label={`${child.nickname} মুছুন`}
                  onClick={() => setToDelete(child)}
                  disabled={!online}
                  className="text-destructive [&_svg]:size-6"
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        )}

        <Button
          type="button"
          size="parent"
          onClick={startAdding}
          disabled={!online || !canAddChild(children.length)}
          className="mt-4 w-full"
        >
          <Plus aria-hidden="true" />
          শিশু যোগ করুন
        </Button>

        {online ? (
          <p role={calm ? "status" : "alert"} className={`mt-2 min-h-6 text-note ${errorClass}`}>
            {draft ? "" : error}
          </p>
        ) : (
          <p role="status" data-testid="children-offline" className="mt-2 min-h-6 text-note text-muted-foreground">
            {OFFLINE_REASON}
          </p>
        )}

        <Sheet open={draft !== null} onOpenChange={(open) => !open && setDraft(null)}>
          <SheetContent side="bottom">
            <SheetHeader>
              <SheetTitle className="text-title">
                {draft?.id === null ? "নতুন শিশু" : "Profile বদলান"}
              </SheetTitle>
              <SheetDescription>ডাকনাম, বয়স ও একটি রং বেছে নিন।</SheetDescription>
            </SheetHeader>
            {draft && (
              <form onSubmit={(event) => void save(event)} className="flex flex-col gap-5 pt-2">
                <label className="flex flex-col gap-1.5 text-note font-semibold">
                  ডাকনাম
                  <Input
                    value={draft.nickname}
                    onChange={(event) =>
                      setDraft({ ...draft, nickname: limitNickname(event.target.value) })
                    }
                    autoComplete="off"
                    className="h-14 rounded-2xl border-2 border-input bg-background px-4 text-lg shadow-none focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/40 md:text-lg"
                  />
                </label>

                <div>
                  <p id="age-label" className="text-note font-semibold">
                    বয়স
                  </p>
                  <div
                    role="radiogroup"
                    aria-labelledby="age-label"
                    className="mt-1.5 grid grid-cols-2 gap-2"
                  >
                    {AGE_BANDS.map((band) => (
                      <button
                        key={band}
                        type="button"
                        role="radio"
                        aria-checked={draft.ageBand === band}
                        onClick={() => setDraft({ ...draft, ageBand: band })}
                        className="press touch-target rounded-2xl border-2 border-input bg-card text-lg font-semibold focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden aria-checked:border-primary aria-checked:bg-primary aria-checked:text-primary-foreground"
                      >
                        {ageBandLabel(band)}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p id="color-label" className="text-note font-semibold">
                    রং
                  </p>
                  <div
                    role="radiogroup"
                    aria-labelledby="color-label"
                    className="mt-1.5 grid grid-cols-6 gap-2"
                  >
                    {CHILD_COLORS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        role="radio"
                        aria-checked={draft.color === color}
                        aria-label={COLOR_NAMES[color]}
                        onClick={() => setDraft({ ...draft, color })}
                        className="press aspect-square rounded-full border-4 border-transparent outline-offset-2 focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden aria-checked:border-foreground"
                        style={{ backgroundColor: childColorVar(color) }}
                      />
                    ))}
                  </div>
                </div>

                <p role={calm ? "status" : "alert"} className={`min-h-6 text-note ${errorClass}`}>
                  {error}
                </p>

                <div className="grid grid-cols-2 gap-3">
                  <Button type="button" variant="soft" size="parent" onClick={() => setDraft(null)}>
                    বাদ দিন
                  </Button>
                  <Button
                    type="submit"
                    size="parent"
                    disabled={busy || !isNicknameValid(draft.nickname)}
                  >
                    {busy ? "অপেক্ষা করুন…" : "Save করুন"}
                  </Button>
                </div>
              </form>
            )}
          </SheetContent>
        </Sheet>

      <AlertDialog open={toDelete !== null} onOpenChange={(open) => !open && setToDelete(null)}>
        <AlertDialogContent className="max-w-[calc(100vw-2rem)] rounded-3xl sm:max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl">{toDelete?.nickname}-এর profile মুছবেন?</AlertDialogTitle>
            <AlertDialogDescription className="text-base">
              এই শিশুর সব progress-ও মুছে যাবে। এটি আর ফেরানো যাবে না।
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel className="h-14 rounded-full text-lg">না, থাক</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                void confirmDelete();
              }}
              className="h-14 rounded-full bg-destructive text-lg text-destructive-foreground hover:bg-destructive/90"
            >
              হ্যাঁ, মুছুন
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      </section>
    </Card>
  );
}
