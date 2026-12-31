import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold select-none transition-[transform,background-color,border-color,color,opacity,box-shadow] duration-150 ease-out-expo active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-45 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        // Gold for the one primary action on a screen
        default: "gold-fill hover:brightness-105",
        // A lighter black for most actions
        secondary: "bg-secondary text-secondary-foreground hover:bg-accent",
        // Quieter still: gold words on nothing much
        outline: "bg-secondary/60 text-gold hover:bg-accent",
        // Ghost for minimal actions
        ghost: "text-foreground hover:bg-accent",
        destructive: "bg-destructive/15 text-destructive hover:bg-destructive/25",
        // On gold: ink for the main action, a shade of the gold for the other
        ink: "bg-[hsl(var(--ink))] text-[hsl(var(--on-ink))] hover:bg-[hsl(var(--ink)/0.9)]",
        inkQuiet: "bg-[hsl(var(--ink)/0.13)] text-[hsl(var(--ink))] hover:bg-[hsl(var(--ink)/0.2)]",
        link: "text-primary underline-offset-4 hover:underline active:scale-100",
      },
      size: {
        default: "h-11 px-5",
        // 40px tall to look at, at least 44px to hit: the ::after extends the tap area.
        sm: "relative h-10 px-4 text-[0.8125rem] after:absolute after:inset-x-0 after:-inset-y-0.5 after:content-['']",
        lg: "h-12 px-7 text-[0.9375rem]",
        icon: "h-11 w-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
