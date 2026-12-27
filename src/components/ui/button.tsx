import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const buttonStyles = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl font-semibold transition-[background-color,border-color,color,box-shadow,transform] duration-200 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        primary: "bg-primary-solid text-on-primary shadow-[0_2px_10px_rgba(7,85,201,0.18)] hover:bg-primary-solid-hover",
        accent: "bg-secondary text-on-secondary shadow-[0_2px_10px_rgba(255,201,40,0.24)] hover:bg-secondary-light",
        outline: "border border-border bg-surface text-heading hover:border-primary/40 hover:bg-primary-soft",
        secondary: "bg-primary-soft text-primary-dark hover:bg-primary-soft/80",
        ghost: "text-primary-dark hover:bg-primary-soft",
        danger: "border border-danger/30 bg-surface text-danger hover:bg-danger-soft",
      },
      size: {
        sm: "h-9 px-3 text-xs",
        md: "h-11 px-5 text-sm",
        lg: "h-13 px-6 text-sm",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonStyles> {}

export function Button({ className, variant, size, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={cn(buttonStyles({ variant, size }), className)} {...props} />;
}
