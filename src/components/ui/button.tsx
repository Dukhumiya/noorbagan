import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

/**
 * The app's one button. Looks: primary (default), soft, quiet and danger.
 * Sizes: "child" for anything a child taps (64px and up), "parent" for the Parent Area,
 * "round" for a single icon. Every button presses down softly and springs back.
 */
const buttonVariants = cva(
  "press inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold cursor-pointer select-none focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 disabled:cursor-not-allowed [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground shadow-soft hover:bg-primary/92",
        soft: "bg-secondary text-secondary-foreground shadow-rest hover:bg-secondary/80",
        quiet: "text-foreground hover:bg-secondary/70",
        danger: "bg-destructive text-destructive-foreground shadow-soft hover:bg-destructive/90",
        destructive: "bg-destructive text-destructive-foreground shadow-rest hover:bg-destructive/90",
        outline:
          "border border-input bg-background shadow-rest hover:bg-accent hover:text-accent-foreground",
        secondary: "bg-secondary text-secondary-foreground shadow-rest hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary underline underline-offset-4",
      },
      size: {
        default: "h-9 px-4 py-2 [&_svg]:size-4",
        child: "touch-target px-8 py-4 text-3xl font-bold [&_svg]:size-8",
        parent: "min-h-14 px-6 py-3 text-xl font-bold [&_svg]:size-6",
        round: "touch-target size-16 [&_svg]:size-7",
        xs: "h-6 gap-1 px-2 text-xs [&_svg]:size-3",
        sm: "h-8 px-3 text-xs [&_svg]:size-4",
        lg: "h-10 px-8 [&_svg]:size-4",
        icon: "h-9 w-9 [&_svg]:size-4",
        "icon-xs": "h-6 w-6 [&_svg]:size-3",
        "icon-sm": "h-8 w-8 [&_svg]:size-4",
        "icon-lg": "h-10 w-10 [&_svg]:size-4",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
