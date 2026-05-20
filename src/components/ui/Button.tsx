import { cn } from "@/lib/utils";
import Link from "next/link";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost";
  size?: "sm" | "md" | "lg";
  href?: string;
}

const variants = {
  primary: "bg-brand-500 text-white hover:bg-brand-600 active:bg-brand-700",
  secondary: "bg-surface border border-hairline text-ink hover:bg-surface-strong",
  outline: "border-2 border-brand-500 text-brand-600 hover:bg-brand-50",
  ghost: "text-ink hover:bg-surface-strong",
};

const sizes = {
  sm: "px-3 py-1.5 text-body-sm rounded-lg",
  md: "px-4 py-2.5 text-body-md rounded-lg",
  lg: "px-6 py-3 text-title-md rounded-full",
};

export function Button({
  variant = "primary",
  size = "md",
  href,
  className,
  children,
  ...props
}: ButtonProps) {
  const classes = cn(
    "inline-flex items-center justify-center font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed tap-target",
    variants[variant],
    sizes[size],
    className
  );

  if (href) {
    return (
      <Link href={href} className={classes}>
        {children}
      </Link>
    );
  }

  return (
    <button className={classes} {...props}>
      {children}
    </button>
  );
}
