import { useState, type FormEvent } from "react";

import { Input } from "@/components/ui/input";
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

const field = "h-14 rounded-2xl bg-card px-4 text-lg md:text-lg";
const textLink = "touch-target px-2 text-lg font-semibold text-primary underline underline-offset-4";

/** Email + password for the parent. Children never see or need this. */
export function ParentAuth() {
  const [mode, setMode] = useState<Mode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  const switchTo = (next: Mode) => {
    setMode(next);
    setNotice(null);
    setPassword("");
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    if (!navigator.onLine) {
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
        const { error } = await supabase.auth.signInWithPassword({ email: address, password });
        if (error) setNotice({ kind: "error", text: authErrorMessage(error.code) });
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: address,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/parent`,
            data: { display_name: name.trim() },
          },
        });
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
        const { error } = await supabase.auth.resetPasswordForEmail(address, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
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
    <section className="rounded-3xl bg-card p-5 shadow-soft">
      <h2 className="text-2xl font-bold">{TITLES[mode]}</h2>
      <p className="mt-1 text-base text-muted-foreground">
        {mode === "forgot"
          ? "আপনার email লিখুন। Password বদলানোর link পাঠানো হবে।"
          : "একবার sign in করলে এই device পরিবারকে মনে রাখবে। শিশুদের কোনো login লাগবে না।"}
      </p>

      <form onSubmit={(event) => void submit(event)} className="mt-4 flex flex-col gap-3" noValidate>
        {mode === "signup" && (
          <label className="flex flex-col gap-1 text-base font-semibold">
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
        <label className="flex flex-col gap-1 text-base font-semibold">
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
          <label className="flex flex-col gap-1 text-base font-semibold">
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
          className={`min-h-6 text-base ${notice?.kind === "error" ? "text-destructive" : "text-foreground"}`}
        >
          {notice?.text ?? ""}
        </p>

        <button
          type="submit"
          disabled={busy || email.trim().length === 0}
          className="touch-target rounded-full bg-primary px-6 py-3 text-xl font-bold text-primary-foreground disabled:opacity-50"
        >
          {busy ? "একটু অপেক্ষা করুন…" : SUBMIT[mode]}
        </button>
      </form>

      <div className="mt-3 flex flex-wrap justify-center gap-x-4">
        {mode !== "signin" && (
          <button type="button" className={textLink} onClick={() => switchTo("signin")}>
            Sign in-এ ফিরুন
          </button>
        )}
        {mode === "signin" && (
          <>
            <button type="button" className={textLink} onClick={() => switchTo("signup")}>
              নতুন account খুলুন
            </button>
            <button type="button" className={textLink} onClick={() => switchTo("forgot")}>
              Password ভুলে গেছেন?
            </button>
          </>
        )}
      </div>
    </section>
  );
}
