/** The spoken line, written out at the bottom of a scene. */
export function Subtitle({ text }: { text: string }) {
  return (
    <p
      aria-live="polite"
      className="absolute inset-x-4 bottom-3 rounded-3xl bg-card/95 px-5 py-4 text-center text-title font-semibold text-card-foreground shadow-soft"
    >
      {text}
    </p>
  );
}

/**
 * The gentle note after an answer: never a fail screen, always a hint. `say` and `praise`
 * are the lines the voice speaks, written out so the words are on screen too.
 */
export function RetryNote({
  hint,
  say = null,
  praise = null,
}: {
  hint: string | null;
  say?: string | null;
  praise?: string | null;
}) {
  return (
    <p
      aria-live="polite"
      className="min-h-16 text-center text-body text-muted-foreground"
      data-testid="answer-note"
    >
      {hint !== null ? (
        <>
          {say !== null && (
            <span className="block text-foreground" data-testid="retry-line">
              {say}
            </span>
          )}
          <span className="block font-bold text-foreground">আবার চেষ্টা করি</span>
          {hint}
        </>
      ) : praise !== null ? (
        <span className="block font-bold text-foreground" data-testid="praise-line">
          {praise}
        </span>
      ) : null}
    </p>
  );
}
