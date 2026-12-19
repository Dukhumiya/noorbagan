import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";

import { PhoneScreen } from "@/components/PhoneScreen";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { authErrorMessage, PASSWORD_MIN_LENGTH } from "@/lib/auth/auth-messages";
import { useSession } from "@/lib/auth/use-session";

export const Route = createFileRoute("/reset-password")({
  // The link from the email carries its key in the address, which only the browser sees.
  ssr: false,
  head: () => ({
    meta: [
      { title: "নূর বাগান — নতুন password" },
      { name: "description", content: "নূর বাগানের অভিভাবক account-এর জন্য নতুন password দিন।" },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "নূর বাগান — নতুন password" },
      { property: "og:description", content: "নূর বাগানের অভিভাবক account-এর জন্য নতুন password দিন।" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResetPassword,
});

const mainLink =
  "touch-target flex items-center justify-center rounded-full bg-primary px-6 py-3 text-xl font-bold text-primary-foreground";

function ResetPassword() {
  const { ready, session } = useSession();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    if (password.length < PASSWORD_MIN_LENGTH) {
      setError(authErrorMessage("weak_password"));
      return;
    }
    setBusy(true);
    setError("");
    const { error: failure } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (failure) setError(authErrorMessage(failure.code));
    else setDone(true);
  };

  return (
    <PhoneScreen className="flex flex-col justify-center gap-5 bg-background px-5">
      <h1 className="text-3xl font-bold">নতুন password</h1>

      {done ? (
        <>
          <p className="text-xl">Password বদলানো হয়েছে।</p>
          <Link to="/parent" className={mainLink}>
            অভিভাবক এলাকায় যান
          </Link>
        </>
      ) : !ready ? (
        <p className="text-xl text-muted-foreground">একটু অপেক্ষা করুন…</p>
      ) : !session ? (
        <>
          <p className="text-xl">এই link আর কাজ করছে না। আবার একটি link চেয়ে নিন।</p>
          <Link to="/parent" className={mainLink}>
            অভিভাবক এলাকায় যান
          </Link>
        </>
      ) : (
        <form onSubmit={(event) => void submit(event)} className="flex flex-col gap-3" noValidate>
          <label className="flex flex-col gap-1 text-base font-semibold">
            নতুন password
            <Input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="new-password"
              className="h-14 rounded-2xl bg-card px-4 text-lg md:text-lg"
            />
          </label>
          <p role="alert" className="min-h-6 text-base text-destructive">
            {error}
          </p>
          <button
            type="submit"
            disabled={busy || password.length === 0}
            className="touch-target rounded-full bg-primary px-6 py-3 text-xl font-bold text-primary-foreground disabled:opacity-50"
          >
            {busy ? "একটু অপেক্ষা করুন…" : "Password বদলান"}
          </button>
        </form>
      )}
    </PhoneScreen>
  );
}
