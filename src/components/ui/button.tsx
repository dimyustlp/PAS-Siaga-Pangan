import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "group/btn inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold transition-[transform,background-color,border-color,box-shadow,filter] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 aria-busy:cursor-progress [@media(pointer:coarse)]:min-h-11",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground bg-gradient-to-b from-[#2D6A4F] to-[#1B4332] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_8px_18px_-8px_rgba(27,67,50,0.55)] hover:-translate-y-px hover:brightness-110",
        outline: "border border-input bg-white text-foreground shadow-[0_1px_2px_rgba(27,67,50,0.08)] hover:-translate-y-px hover:border-[#B7E4C7] hover:bg-accent",
        ghost: "hover:bg-ink/[0.06]",
        destructive: "border border-destructive/40 bg-destructive/15 text-[hsl(0_70%_40%)] hover:bg-destructive/25",
        bahaya: "bg-[hsl(0_72%_42%)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_8px_18px_-8px_rgba(150,20,20,0.55)] hover:-translate-y-px hover:brightness-110",
      },
      size: {
        default: "h-10 px-5 py-2",
        sm: "h-9 px-4",
        lg: "h-11 px-6",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  /** Tampilkan putaran memuat dan kunci tombol selama proses berjalan. */
  memuat?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, memuat = false, children, disabled, ...props }, ref) => {
    if (asChild) return <Slot className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props}>{children}</Slot>;
    return (
      <button className={cn(buttonVariants({ variant, size, className }))} ref={ref} disabled={disabled || memuat} aria-busy={memuat || undefined} {...props}>
        {memuat && <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden />}
        {children}
      </button>
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
