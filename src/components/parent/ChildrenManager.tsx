import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";

import { ChildAvatar } from "@/components/ChildAvatar";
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
import { Input } from "@/components/ui/input";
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

function failureText(result: SaveResult): string {
  if (result.ok) return "";
  switch (result.reason) {
    case "offline":
      return "Internet নেই। Online হলে আবার চেষ্টা করুন।";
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
    if (result.ok) setDraft(null);
    setError(failureText(result));
  };

  const confirmDelete = async () => {
    if (!toDelete || busy) return;
    setBusy(true);
    const result = await deleteChild(toDelete.id);
    setBusy(false);
    setToDelete(null);
    setError(failureText(result));
  };

  return (
    <section className="rounded-3xl bg-card p-5 shadow-soft" aria-labelledby="children-heading">
      <h2 id="children-heading" className="text-2xl font-bold">
        শিশুর profile
      </h2>
      <p className="mt-1 text-base text-muted-foreground">
        শুধু ডাকনাম, বয়স ও রং রাখা হয়। সর্বোচ্চ {toBanglaDigits(MAX_CHILDREN)} জন।
      </p>

      <ul className="mt-4 flex flex-col gap-3">
        {children.map((child) => (
          <li
            key={child.id}
            className="grid grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-3 rounded-2xl bg-muted p-3"
          >
            <ChildAvatar color={child.color} className="size-16" />
            <span className="min-w-0">
              <span className="block truncate text-xl font-semibold">{child.nickname}</span>
              <span className="block text-base text-muted-foreground">{ageBandLabel(child.ageBand)}</span>
            </span>
            <button
              type="button"
              aria-label={`${child.nickname} বদলান`}
              onClick={() => startEditing(child)}
              className="touch-target flex size-16 items-center justify-center rounded-full bg-secondary text-secondary-foreground"
            >
              <Pencil className="size-6" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label={`${child.nickname} মুছুন`}
              onClick={() => setToDelete(child)}
              className="touch-target flex size-16 items-center justify-center rounded-full bg-secondary text-destructive"
            >
              <Trash2 className="size-6" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>

      {children.length === 0 && !draft && (
        <p className="mt-2 text-lg text-muted-foreground">এখনো কোনো শিশু যোগ করা হয়নি।</p>
      )}

      {draft ? (
        <form onSubmit={(event) => void save(event)} className="mt-4 flex flex-col gap-4 rounded-2xl border-2 border-border p-4">
          <h3 className="text-xl font-bold">{draft.id === null ? "নতুন শিশু" : "Profile বদলান"}</h3>

          <label className="flex flex-col gap-1 text-base font-semibold">
            ডাকনাম
            <Input
              value={draft.nickname}
              onChange={(event) => setDraft({ ...draft, nickname: limitNickname(event.target.value) })}
              autoComplete="off"
              className="h-14 rounded-2xl bg-background px-4 text-lg md:text-lg"
            />
          </label>

          <div>
            <p id="age-label" className="text-base font-semibold">
              বয়স
            </p>
            <div role="radiogroup" aria-labelledby="age-label" className="mt-1 grid grid-cols-2 gap-2">
              {AGE_BANDS.map((band) => (
                <button
                  key={band}
                  type="button"
                  role="radio"
                  aria-checked={draft.ageBand === band}
                  onClick={() => setDraft({ ...draft, ageBand: band })}
                  className="touch-target rounded-2xl border-2 border-border bg-background text-lg font-semibold aria-checked:border-primary aria-checked:bg-primary aria-checked:text-primary-foreground"
                >
                  {ageBandLabel(band)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p id="color-label" className="text-base font-semibold">
              রং
            </p>
            <div role="radiogroup" aria-labelledby="color-label" className="mt-1 grid grid-cols-6 gap-2">
              {CHILD_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  role="radio"
                  aria-checked={draft.color === color}
                  aria-label={COLOR_NAMES[color]}
                  onClick={() => setDraft({ ...draft, color })}
                  className="aspect-square rounded-full border-4 border-transparent outline-offset-2 aria-checked:border-foreground"
                  style={{ backgroundColor: childColorVar(color) }}
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setDraft(null)}
              className="touch-target rounded-full bg-secondary text-lg font-bold text-secondary-foreground"
            >
              বাদ দিন
            </button>
            <button
              type="submit"
              disabled={busy || !isNicknameValid(draft.nickname)}
              className="touch-target rounded-full bg-primary text-lg font-bold text-primary-foreground disabled:opacity-50"
            >
              {busy ? "অপেক্ষা করুন…" : "Save করুন"}
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={startAdding}
          disabled={!canAddChild(children.length)}
          className="touch-target mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-xl font-bold text-primary-foreground disabled:opacity-50"
        >
          <Plus className="size-6" aria-hidden="true" />
          শিশু যোগ করুন
        </button>
      )}

      <p role="alert" className="mt-2 min-h-6 text-base text-destructive">
        {error}
      </p>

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
  );
}
