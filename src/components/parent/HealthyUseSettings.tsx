import { useState } from "react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { defaultSetting, saveFamilySetting, useMealSetting } from "@/lib/family/meal-settings";
import { DAILY_LIMITS } from "@/lib/healthy-use/rules";
import { districts } from "@/lib/healthy-use/prayers";
import { useSession } from "@/lib/auth/use-session";
import { toBanglaDigits } from "@/lib/bangla";
export function HealthyUseSettings() {
  const saved = useMealSetting();
  const setting = saved ?? defaultSetting;
  const { session } = useSession();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  async function save(patch: Partial<typeof defaultSetting>) {
    setSaving(true);
    setError(false);
    try {
      if (await saveFamilySetting(patch)) toast("সংরক্ষণ হয়েছে");
      else setError(true);
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  }
  return (
    <Card asChild className="p-5">
      <section aria-labelledby="healthy-title">
        <h2 id="healthy-title" className="text-title font-bold">
          শেখা ও বিশ্রামের নিয়ম
        </h2>
        {!session ? (
          <p className="mt-3 text-note text-muted-foreground">
            Sign in করলে নিয়ম বেছে নিতে পারবেন।
          </p>
        ) : (
          <div className="mt-4 flex flex-col gap-5">
            <fieldset>
              <legend className="text-body font-semibold">প্রতিদিন কতক্ষণ</legend>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {DAILY_LIMITS.map((n) => (
                  <label
                    key={n}
                    className="press touch-target flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-muted p-2 has-checked:bg-accent"
                  >
                    <input
                      type="radio"
                      name="daily-limit"
                      value={n}
                      checked={setting.dailyLimitMinutes === n}
                      disabled={saving}
                      onChange={() => void save({ dailyLimitMinutes: n })}
                    />
                    <span>{toBanglaDigits(n)} মিনিট</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="touch-target flex items-center justify-between gap-4">
              <span className="text-body font-semibold">সালাতের সময় বিরতি</span>
              <Switch
                aria-label="সালাতের সময় বিরতি"
                checked={setting.salahPause}
                disabled={saving}
                onCheckedChange={(on) => void save({ salahPause: on })}
              />
            </label>
            <div>
              <label htmlFor="district" className="text-body font-semibold">
                জেলা
              </label>
              <Select
                value={setting.district}
                disabled={saving}
                onValueChange={(district) => void save({ district })}
              >
                <SelectTrigger
                  id="district"
                  aria-label="জেলা"
                  className="mt-2 min-h-16 w-full text-body"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {districts.map((d) => (
                    <SelectItem key={d.name} value={d.name} className="min-h-12 text-body">
                      {d.name_bn}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <p className="text-note text-muted-foreground">
              Karachi পদ্ধতি · আসর: Hanafi · GPS নয়। হিসাব করা সময় স্থানীয় মসজিদের সময় থেকে
              কিছুটা আলাদা হতে পারে।
            </p>
            <p className="text-note text-muted-foreground">
              চলতে থাকা পাঠ আগে শেষ হবে। খাওয়ার সময় ফোন রাখার অংশটি সময়ের হিসাবে ধরা হয় না।
            </p>
            <p role="status" className="text-note">
              {error
                ? "সেভ হয়নি। আবার চেষ্টা করুন।"
                : saved && !saved.synced
                  ? "এই ফোনে সেভ হয়েছে। অনলাইনে sync হবে।"
                  : ""}
            </p>
          </div>
        )}
      </section>
    </Card>
  );
}
