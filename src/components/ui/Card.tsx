import { cn } from "@/lib/utils";

interface CardProps {
  className?: string;
  children: React.ReactNode;
  padding?: "sm" | "md" | "lg";
}

const paddings = {
  sm: "p-3",
  md: "p-4",
  lg: "p-6",
};

export function Card({ className, children, padding = "md" }: CardProps) {
  return (
    <div
      className={cn(
        "bg-canvas rounded-md border border-hairline shadow-card",
        paddings[padding],
        className
      )}
    >
      {children}
    </div>
  );
}
