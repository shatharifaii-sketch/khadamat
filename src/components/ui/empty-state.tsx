import * as React from "react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon?: React.ElementType;
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Usually a <Button />. */
  action?: React.ReactNode;
  /** "page" for full sections, "inline" for small lists/rows. */
  size?: "page" | "inline";
  className?: string;
}

/** One consistent look for "nothing here yet" across the app. */
export const EmptyState = ({
  icon: Icon,
  title,
  description,
  action,
  size = "page",
  className,
}: EmptyStateProps) => (
  <div
    className={cn(
      "flex flex-col items-center justify-center text-center",
      size === "page"
        ? "gap-3 rounded-xl border border-dashed bg-card/50 px-6 py-14"
        : "gap-2 rounded-lg bg-muted/40 px-4 py-8",
      className,
    )}
  >
    {Icon && (
      <span
        className={cn(
          "flex items-center justify-center rounded-xl bg-accent text-accent-foreground",
          size === "page" ? "mb-1 size-14" : "size-10",
        )}
      >
        <Icon className={size === "page" ? "size-7" : "size-5"} strokeWidth={1.75} />
      </span>
    )}
    <h3 className={cn("font-semibold", size === "page" ? "text-lg" : "text-base")}>
      {title}
    </h3>
    {description && (
      <p className="max-w-sm text-sm text-muted-foreground">{description}</p>
    )}
    {action && <div className="mt-2">{action}</div>}
  </div>
);

export default EmptyState;
