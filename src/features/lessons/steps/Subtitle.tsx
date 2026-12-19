/** The spoken line, written out at the bottom of a scene. */
export function Subtitle({ text }: { text: string }) {
  return (
    <p
      aria-live="polite"
      className="absolute inset-x-4 bottom-3 rounded-3xl bg-card/95 px-5 py-4 text-center text-2xl leading-snug font-semibold text-card-foreground shadow-soft"
    >
      {text}
    </p>
  );
}

/** The gentle note after a wrong answer: never a fail screen, always a hint. */
export function RetryNote({ hint }: { hint: string | null }) {
  return (
    <p aria-live="polite" className="min-h-16 text-center text-xl text-muted-foreground">
      {hint !== null ? (
        <>
          <span className="block font-bold text-foreground">আবার চেষ্টা করি</span>
          {hint}
        </>
      ) : null}
    </p>
  );
}
