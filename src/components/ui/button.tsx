import * as React from "react";
import { cn } from "@/lib/cn";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "accent" | "outline" | "ghost" | "danger";
  size?: "md" | "lg" | "sm";
}

const VARIANT_CLASSES: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary:
    "bg-navy text-white border border-navy hover:bg-navy-hover active:translate-y-px",
  accent:
    "bg-emerald text-white border border-emerald hover:bg-emerald-hover active:translate-y-px",
  outline:
    "bg-surface text-navy border border-stone hover:bg-paper active:translate-y-px",
  ghost: "bg-transparent text-ink border border-transparent hover:bg-stone/40",
  danger:
    "bg-brick text-white border border-brick hover:bg-brick/90 active:translate-y-px",
};

const SIZE_CLASSES: Record<NonNullable<ButtonProps["size"]>, string> = {
  sm: "min-h-11 px-3.5 text-sm", // 44px minimum tap target
  md: "min-h-12 px-5 text-sm",   // 48px comfortable mobile tap target
  lg: "min-h-13 px-6 text-base", // 52px primary CTA
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", type = "button", ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          "inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed select-none",
          VARIANT_CLASSES[variant],
          SIZE_CLASSES[size],
          className
        )}
        {...props}
      />
    );
  }
);

Button.displayName = "Button";
