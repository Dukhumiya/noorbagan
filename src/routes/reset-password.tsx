import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";

import { PhoneScreen } from "@/components/PhoneScreen";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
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
    <PhoneScreen className="flex flex-col justify-center bg-paper px-5">
      <Card className="flex flex-col gap-5 p-5">
      <h1 className="text-heading font-bold">নতুন password</h1>

      {done ? (
        <>
          <p className="text-body">Password বদলানো হয়েছে।</p>
          <Button asChild size="parent">
            <Link to="/parent">অভিভাবক এলাকায় যান</Link>
          </Button>
        </>
      ) : !ready ? (
        <>
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full rounded-full" />
        </>
      ) : !session ? (
        <>
          <p className="text-body">এই link আর কাজ করছে না। আবার একটি link চেয়ে নিন।</p>
          <Button asChild size="parent">
            <Link to="/parent">অভিভাবক এলাকায় যান</Link>
          </Button>
        </>
      ) : (
        <form onSubmit={(event) => void submit(event)} className="flex flex-col gap-3" noValidate>
          <label className="flex flex-col gap-1.5 text-note font-semibold">
            নতুন password
            <Input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="new-password"
              className="h-14 rounded-2xl border-2 border-input bg-background px-4 text-lg shadow-none focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/40 md:text-lg"
            />
          </label>
          <p role="alert" className="min-h-6 text-note text-destructive">
            {error}
          </p>
          <Button type="submit" size="parent" disabled={busy || password.length === 0}>
            {busy ? "একটু অপেক্ষা করুন…" : "Password বদলান"}
          </Button>
        </form>
      )}
      </Card>
    </PhoneScreen>
  );
}
