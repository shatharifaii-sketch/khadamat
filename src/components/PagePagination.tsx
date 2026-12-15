import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { PAGE_SIZE } from "@/hooks/useAdminFunctionality";
import { cn } from "@/lib/utils";

/** 1 … 4 5 [6] 7 8 … 20 */
export function getPageItems(current: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const items: (number | "…")[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  // a gap of exactly one page shows that page instead of "…"
  if (start === 3) items.push(2);
  else if (start > 3) items.push("…");
  for (let i = start; i <= end; i++) items.push(i);
  if (end === total - 2) items.push(total - 1);
  else if (end < total - 2) items.push("…");
  items.push(total);
  return items;
}

interface Props {
  page: number;
  /** i18n namespace that holds the `pagination.*` keys. */
  ns?: "admin" | "services";
  totalCount: number;
  onPageChange: (page: number) => void;
  pageSize?: number;
  className?: string;
}

/** "1–10 of 42" + numbered page buttons (admin tables and find-service). */
const TablePagination = ({
  page,
  totalCount,
  onPageChange,
  pageSize = PAGE_SIZE,
  className,
  ns = "admin",
}: Props) => {
  const { t } = useTranslation(ns);
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const from = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, totalCount);

  return (
    <nav
      aria-label={t("pagination.label")}
      className={cn(
        "mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row",
        className,
      )}
    >
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {t("pagination.showing", { from, to, total: totalCount })}
      </p>

      {totalPages > 1 && (
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
            aria-label={t("pagination.previous")}
          >
            <ChevronLeft className="rtl:rotate-180" />
          </Button>
          {getPageItems(page, totalPages).map((item, i) =>
            item === "…" ? (
              <span
                key={`gap-${i}`}
                className="flex size-8 items-center justify-center text-muted-foreground"
                aria-hidden
              >
                …
              </span>
            ) : (
              <Button
                key={item}
                variant={item === page ? "default" : "ghost"}
                size="icon-sm"
                onClick={() => onPageChange(item)}
                aria-current={item === page ? "page" : undefined}
                aria-label={t("pagination.page", { page: item })}
                className="tabular-nums"
              >
                {item}
              </Button>
            ),
          )}
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => onPageChange(page + 1)}
            disabled={page >= totalPages}
            aria-label={t("pagination.next")}
          >
            <ChevronRight className="rtl:rotate-180" />
          </Button>
        </div>
      )}
    </nav>
  );
};

export default TablePagination;
