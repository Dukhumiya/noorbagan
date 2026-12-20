import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { withTimeout } from "@/lib/net";
import { useOnline } from "@/lib/use-online";

import { WelcomeArt } from "./WelcomeArt";
import { supabase } from "@/integrations/supabase/client";
import { authErrorMessage, PASSWORD_MIN_LENGTH } from "@/lib/auth/auth-messages";

type Mode = "signin" | "signup" | "forgot";
interface Notice {
  kind: "error" | "info";
  text: string;
}

const TITLES: Record<Mode, string> = {
  signin: "Sign in করুন",
  signup: "নতুন account খুলুন",
  forgot: "Password ভুলে গেছেন?",
};
const SUBMIT: Record<Mode, string> = {
  signin: "Sign in",
  signup: "Account খুলুন",
  forgot: "Link পাঠান",
};

const field =
  "h-14 rounded-2xl border-2 border-input bg-background px-4 text-lg shadow-none focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/40 md:text-lg";
const label = "flex flex-col gap-1.5 text-note font-semibold";
const AUTH_TIMEOUT_MS = 15_000;
const textLink = "touch-target h-auto px-2 text-lg font-semibold";

/** Email + password for the parent. Children never see or need this. */
export function ParentAuth() {
  const [mode, setMode] = useState<Mode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const online = useOnline();

  const switchTo = (next: Mode) => {
    setMode(next);
    setNotice(null);
    setPassword("");
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    if (!online) {
      setNotice({ kind: "error", text: "Internet নেই। Online হলে আবার চেষ্টা করুন।" });
      return;
    }
    if (mode !== "forgot" && password.length < PASSWORD_MIN_LENGTH) {
      setNotice({ kind: "error", text: authErrorMessage("weak_password") });
      return;
    }
    setBusy(true);
    setNotice(null);
    const address = email.trim();
    try {
      if (mode === "signin") {
        const { error } = await withTimeout(
          supabase.auth.signInWithPassword({ email: address, password }),
          AUTH_TIMEOUT_MS,
          "sign in",
        );
        if (error) setNotice({ kind: "error", text: authErrorMessage(error.code) });
      } else if (mode === "signup") {
        const { data, error } = await withTimeout(
          supabase.auth.signUp({
            email: address,
            password,
            options: {
              emailRedirectTo: `${window.location.origin}/parent`,
              data: { display_name: name.trim() },
            },
          }),
          AUTH_TIMEOUT_MS,
          "sign up",
        );
        if (error) setNotice({ kind: "error", text: authErrorMessage(error.code) });
        else if (!data.session) {
          // Not signed in yet: the account opens after the email link is used.
          setNotice({
            kind: "info",
            text: "আপনার email-এ একটি link পাঠানো হয়েছে। Link-এ চাপ দিয়ে account নিশ্চিত করুন, তারপর sign in করুন।",
          });
          setMode("signin");
          setPassword("");
        }
      } else {
        const { error } = await withTimeout(
          supabase.auth.resetPasswordForEmail(address, {
            redirectTo: `${window.location.origin}/reset-password`,
          }),
          AUTH_TIMEOUT_MS,
          "password link",
        );
        if (error) setNotice({ kind: "error", text: authErrorMessage(error.code) });
        else setNotice({ kind: "info", text: "Password বদলানোর link আপনার email-এ পাঠানো হয়েছে।" });
      }
    } catch {
      setNotice({ kind: "error", text: authErrorMessage(undefined) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card asChild className="overflow-hidden">
      <section aria-labelledby="auth-heading">
        <WelcomeArt className="block w-full" />
        <div className="p-5">
          <p className="text-note font-semibold text-primary">নূর বাগানে স্বাগতম</p>
          <h2 id="auth-heading" className="text-title font-bold">
            {TITLES[mode]}
          </h2>
          <p className="mt-1 text-note text-muted-foreground">
            {mode === "forgot"
              ? "আপনার email লিখুন। Password বদলানোর link পাঠানো হবে।"
              : "একবার sign in করলে এই device পরিবারকে মনে রাখবে। শিশুদের কোনো login লাগবে না।"}
          </p>

          <form
            onSubmit={(event) => void submit(event)}
            className="mt-5 flex flex-col gap-4"
            noValidate
          >
            {mode === "signup" && (
              <label className={label}>
                আপনার নাম
                <Input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={60}
                  autoComplete="name"
                  className={field}
                />
              </label>
            )}
            <label className={label}>
              Email
              <Input
                type="email"
                inputMode="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                className={field}
              />
            </label>
            {mode !== "forgot" && (
              <label className={label}>
                Password
                <Input
                  type="password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  className={field}
                />
              </label>
            )}

            <p
              role={notice?.kind === "error" ? "alert" : "status"}
              className={
                notice
                  ? `rounded-2xl px-4 py-3 text-note ${notice.kind === "error" ? "bg-secondary text-foreground" : "bg-accent/60 text-accent-foreground"}`
                  : "sr-only"
              }
            >
              {notice?.text ?? ""}
            </p>

            <Button
              type="submit"
              size="parent"
              disabled={busy || !online || email.trim().length === 0}
            >
              {busy ? "একটু অপেক্ষা করুন…" : SUBMIT[mode]}
            </Button>
            {!online && (
              <p role="status" data-testid="auth-offline" className="text-note text-muted-foreground">
                Internet নেই। Online হলে আবার চেষ্টা করুন।
              </p>
            )}
          </form>

          <div className="mt-3 flex flex-wrap justify-center gap-x-4">
            {mode !== "signin" && (
              <Button variant="link" className={textLink} onClick={() => switchTo("signin")}>
                Sign in-এ ফিরুন
              </Button>
            )}
            {mode === "signin" && (
              <>
                <Button variant="link" className={textLink} onClick={() => switchTo("signup")}>
                  নতুন account খুলুন
                </Button>
                <Button variant="link" className={textLink} onClick={() => switchTo("forgot")}>
                  Password ভুলে গেছেন?
                </Button>
              </>
            )}
          </div>
        </div>
      </section>
    </Card>
  );
}
