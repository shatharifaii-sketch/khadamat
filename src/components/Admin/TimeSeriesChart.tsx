import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import { useTranslation } from "react-i18next";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "../ui/chart";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { cn } from "@/lib/utils";

export interface TimeSeriesStats {
  dailyStats?: { day: string; user_count: number }[];
  monthlyStats?: { month: string; user_count: number }[];
  yearlyStats?: { year: string; user_count: number }[];
}

type Range = "day" | "month" | "year";

interface Props extends TimeSeriesStats {
  title: string;
  description?: string;
  variant: "bar" | "line";
  /** Tooltip label for the value. */
  valueLabel?: string;
  className?: string;
}

/**
 * Daily / monthly / yearly chart used on the admin dashboard.
 * - Data is derived on every render, so it updates when the query resolves
 *   (the old charts copied it into state once and stayed empty).
 * - Fixed-height plot area + margins sized for the axis labels, so nothing
 *   is clipped, and min-w-0 so it can shrink inside grid columns.
 * - The plot is always drawn LTR (time runs left to right) even in Arabic.
 */
const TimeSeriesChart = ({
  title,
  description,
  variant,
  valueLabel,
  dailyStats,
  monthlyStats,
  yearlyStats,
  className,
}: Props) => {
  const { t, i18n } = useTranslation("admin");
  const locale = i18n.language === "ar" ? "ar" : "en-US";
  const [range, setRange] = useState<Range>("day");

  const data = useMemo(() => {
    if (range === "day")
      return (dailyStats ?? []).map((d) => ({
        label: new Date(d.day).toLocaleDateString(locale, { month: "short", day: "numeric" }),
        value: d.user_count,
      }));
    if (range === "month")
      return (monthlyStats ?? []).map((m) => ({
        label: new Date(m.month).toLocaleDateString(locale, { month: "short", year: "2-digit" }),
        value: m.user_count,
      }));
    return (yearlyStats ?? []).map((y) => ({
      label: String(new Date(y.year).getFullYear()),
      value: y.user_count,
    }));
  }, [range, dailyStats, monthlyStats, yearlyStats, locale]);

  const config = {
    value: { label: valueLabel ?? title, color: "var(--primary)" },
  };

  const ranges: { key: Range; label: string }[] = [
    { key: "day", label: t("chart.daily") },
    { key: "month", label: t("chart.monthly") },
    { key: "year", label: t("chart.yearly") },
  ];

  const axisProps = {
    tickLine: false,
    axisLine: false,
    tick: { fontSize: 12 },
  } as const;

  return (
    <Card className={cn("min-w-0 shadow-sm", className)}>
      <CardHeader className="flex flex-col gap-3 space-y-0 p-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <CardTitle className="text-lg">{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </div>
        <div
          role="group"
          aria-label={title}
          className="inline-flex w-fit shrink-0 rounded-lg bg-muted p-1"
        >
          {ranges.map((r) => (
            <button
              key={r.key}
              type="button"
              aria-pressed={range === r.key}
              onClick={() => setRange(r.key)}
              className={cn(
                "h-8 rounded-md px-3 text-xs font-medium transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                range === r.key
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {r.label}
            </button>
          ))}
        </div>
      </CardHeader>
      <CardContent className="px-2 pb-4 sm:px-5">
        {data.length === 0 ? (
          <div className="flex h-64 items-center justify-center rounded-lg bg-muted/40 text-sm text-muted-foreground md:h-72">
            {t("table.analytics.web_analytics.no_data")}
          </div>
        ) : (
          <div dir="ltr" className="h-64 w-full min-w-0 md:h-72">
            <ChartContainer config={config} className="aspect-auto h-full w-full">
              {variant === "bar" ? (
                <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid vertical={false} strokeDasharray="4 4" />
                  <XAxis dataKey="label" {...axisProps} tickMargin={8} minTickGap={16} interval="preserveStartEnd" />
                  <YAxis {...axisProps} allowDecimals={false} width={36} tickMargin={4} />
                  <ChartTooltip cursor={{ fillOpacity: 0.4 }} content={<ChartTooltipContent />} />
                  <Bar dataKey="value" name="value" fill="var(--color-value)" radius={[6, 6, 0, 0]} maxBarSize={40} />
                </BarChart>
              ) : (
                <LineChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid vertical={false} strokeDasharray="4 4" />
                  <XAxis dataKey="label" {...axisProps} tickMargin={8} minTickGap={16} interval="preserveStartEnd" />
                  <YAxis {...axisProps} allowDecimals={false} width={36} tickMargin={4} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Line
                    type="monotone"
                    dataKey="value"
                    name="value"
                    stroke="var(--color-value)"
                    strokeWidth={2.5}
                    dot={false}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              )}
            </ChartContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default TimeSeriesChart;
