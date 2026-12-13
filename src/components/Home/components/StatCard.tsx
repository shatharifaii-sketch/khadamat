import { useCountUp } from "@/hooks/useCountUp";
import { LucideIcon } from "lucide-react";
import { useTranslation } from "react-i18next";

interface Props {
  icon: LucideIcon;
  value: number;
  label: string;
}

const StatCard = ({ icon: Icon, value, label }: Props) => {
  const { t } = useTranslation("home");
  const { ref, count } = useCountUp(value);

  return (
    <div
      ref={ref}
      className="flex items-center gap-3 rounded-xl border bg-card p-4 shadow-sm md:gap-4 md:p-5"
    >
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground md:size-12">
        <Icon className="size-5 md:size-6" />
      </span>
      <div className="min-w-0">
        <p className="text-2xl font-bold leading-tight md:text-3xl">
          {value === 0 ? t("stats.soon") : count}
        </p>
        <p className="truncate text-sm text-muted-foreground">{label}</p>
      </div>
    </div>
  );
};

export default StatCard;
