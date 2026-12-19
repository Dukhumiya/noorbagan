import { Toaster as Sonner } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

/** Short confirmations for the Parent Area. Never used in child mode. */
const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      position="top-center"
      duration={2600}
      className="toaster group"
      style={
        {
          "--normal-bg": "var(--card)",
          "--normal-text": "var(--card-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "1.5rem",
        } as React.CSSProperties
      }
      toastOptions={{
        // The library sets its own small type; these keep the toast as readable as a card.
        style: {
          fontFamily: "var(--font-sans)",
          fontSize: "1.125rem",
          fontWeight: 600,
          padding: "1rem 1.25rem",
          boxShadow: "var(--shadow-float)",
        },
        classNames: {
          toast:
            "group toast font-sans group-[.toaster]:rounded-3xl group-[.toaster]:border-border group-[.toaster]:bg-card group-[.toaster]:px-5 group-[.toaster]:py-4 group-[.toaster]:text-lg group-[.toaster]:font-semibold group-[.toaster]:text-card-foreground group-[.toaster]:shadow-float",
          description: "group-[.toast]:text-muted-foreground",
          actionButton: "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground",
          cancelButton: "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
