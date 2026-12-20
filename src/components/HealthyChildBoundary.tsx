import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { useRouterState } from "@tanstack/react-router";
import { PhoneScreen } from "./PhoneScreen";
import { Button } from "./ui/button";
import { LessonSceneHost } from "@/features/lessons/LessonSceneHost";
import { healthStore, setChildPath, startHealth } from "@/lib/healthy-use/coordinator";
import { extendToday } from "@/lib/progress/usage-store";
import { audioManager } from "@/lib/audio/audio-manager";
import { voiceSrc } from "@/features/lessons/lesson-library";
import content from "@/content/healthy-use.json";
import { prayerVoiceId } from "@/lib/audio/voice-lines";
import { ParentGate } from "@/components/parent/ParentGate";
export function HealthyChildBoundary({ children }: { children: ReactNode }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const health = useSyncExternalStore(
    healthStore.subscribe,
    healthStore.getState,
    healthStore.getServerState,
  );
  const childMode = path === "/home" || path === "/meal" || path.startsWith("/lesson/");
  useEffect(() => {
    startHealth();
    setChildPath(path);
  }, [path]);
  if (!childMode) return children;
  if (!health.ready)
    return (
      <PhoneScreen className="flex items-center justify-center bg-paper">
        <p role="status">একটু অপেক্ষা করি…</p>
      </PhoneScreen>
    );
  if (health.block === "prayer" && health.prayer)
    return <PrayerPause name={content.prayers[health.prayer]} prayer={health.prayer} />;
  if (health.block === "break" && health.childId) return <DailyBreak childId={health.childId} />;
  return children;
}
function PrayerPause({ name, prayer }: { name: string; prayer: string }) {
  // The one line on screen is also said, in the clip made for this prayer.
  useEffect(() => {
    audioManager.stopAll();
    void audioManager.playVoice(voiceSrc(prayerVoiceId(prayer)));
    return () => audioManager.stopVoice();
  }, [prayer]);
  return (
    <PhoneScreen
      className="flex items-center justify-center bg-paper px-7 text-center"
      data-testid="prayer-pause"
    >
      <p className="text-heading font-semibold leading-relaxed">
        {content.prayer_bn.replace("{prayer}", name)}
      </p>
    </PhoneScreen>
  );
}
function DailyBreak({ childId }: { childId: string }) {
  const [gate, setGate] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  useEffect(() => {
    audioManager.stopAll();
    void audioManager.playVoice(voiceSrc(content.break_voice));
    return () => audioManager.stopVoice();
  }, []);
  if (gate && !unlocked)
    return <ParentGate onUnlock={() => setUnlocked(true)} onBack={() => setGate(false)} />;
  return (
    <PhoneScreen
      className="flex flex-col items-center justify-center gap-6 bg-paper px-6 text-center"
      data-testid="daily-break"
    >
      <div className="h-72 w-full">
        <LessonSceneHost name="noor-stretch" line={0} />
      </div>
      <p className="text-heading font-bold leading-relaxed">{content.break_bn}</p>
      {unlocked ? (
        <Button
          size="child"
          disabled={saving}
          onClick={async () => {
            setSaving(true);
            try {
              await extendToday(childId);
            } catch {
              setError(true);
            } finally {
              setSaving(false);
            }
          }}
        >
          {content.extend_bn}
        </Button>
      ) : (
        <Button variant="quiet" size="parent" onClick={() => setGate(true)}>
          {content.parent_bn}
        </Button>
      )}
      {error && <p role="alert">আবার চেষ্টা করুন</p>}
    </PhoneScreen>
  );
}
