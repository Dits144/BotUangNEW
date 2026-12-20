import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/app/lib/utils";

const buttonVariants = cva(
  "inline-flex whitespace-nowrap cursor-pointer rounded-[12px] items-center justify-center gap-2 font-semibold transition-[background-color,color,box-shadow,transform] duration-200 focus-visible:outline-none focus-visible:shadow-[var(--focus-ring)] disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]",
  {
    variants: {
      variant: {
        default:
          "bg-[var(--button)] text-white hover:bg-[var(--button-hover)]",
        secondary:
          "bg-[var(--card)] text-[var(--foreground)] border border-[var(--line)] hover:bg-[var(--panel)]",
        outline:
          "bg-[var(--card)] text-[var(--foreground)] border border-[var(--line)] hover:border-[var(--muted-2)] hover:bg-[var(--panel)]",
        ghost:
          "bg-transparent text-[var(--muted)] hover:bg-[var(--panel)] hover:text-[var(--foreground)]",
        danger:
          "bg-[#b93434] text-white hover:bg-[#a12b2b]",
      },
      size: {
        default: "h-11 px-4 text-sm",
        sm: "h-10 px-3.5 text-sm",
        icon: "h-11 w-11 p-0",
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
  asChildLike?: "true";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChildLike, children, ...props }, ref) => {
    if (asChildLike === "true" && React.isValidElement(children)) {
      return React.cloneElement(children as React.ReactElement<{ className?: string }>, {
        className: cn(
          buttonVariants({ variant, size, className }),
          (children.props as { className?: string }).className,
        ),
      });
    }

    return (
      <button
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      >
        {children}
      </button>
    );
  },
);
Button.displayName = "Button";
