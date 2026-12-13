import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Label } from "../ui/label";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { Switch } from "../ui/switch";
import { Hash, Percent } from "lucide-react";
import { useTranslation } from "react-i18next";

interface Props {
  topPaths: { path: string, count: number }[],
  visitsPerDay: { date: string, count: number }[],
  deviceStats: {
    mobile: number,
    desktop: number,
    mobilePercent: number,
    desktopPercentage: number
  } | null
}

const WebAnalytics = ({
  topPaths,
  visitsPerDay,
  deviceStats
}: Props) => {
  const { t } = useTranslation("admin");
  const lang = localStorage.getItem("language") || "en";

  const [showPercent, setShowPercent] = useState<boolean>(false);

  return (
    <div className="mt-6 grid gap-6 md:grid-cols-2">
      <Card className="min-w-0">
        <CardHeader>
          <CardTitle>{t("table.analytics.web_analytics.title")}</CardTitle>
        </CardHeader>
        <CardContent>
          <div>
                <div className="flex flex-col gap-2">
                  <Label>{t("table.analytics.web_analytics.top_paths")}</Label>
                  {
              topPaths.length > 0 ? (
                  <div>
                    {topPaths.map((path, index) => (
                      <div key={index} className={cn("flex items-center justify-between gap-3 rounded-md px-2 py-1.5", index % 2 === 0 ? "bg-muted" : "")}>
                        <span dir="ltr" className="min-w-0 truncate px-2 font-mono text-xs">{path.path}</span>
                        <span className="shrink-0 px-2 font-semibold">{path.count}</span>
                      </div>
                    ))}
                  </div>
              ) : (
                <div>
                  <span className="px-2">{t("table.analytics.web_analytics.no_data")}</span>
                </div>
              )}
                </div>
          </div>
        </CardContent>
      </Card>

      <Card className="min-w-0">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>{t("table.analytics.platforms_used.title")}</CardTitle>
            <div className="flex items-center gap-2 flex-row-reverse">
              <Hash size={16} className={cn(!showPercent ? "text-primary-ink" : "text-muted-foreground")} />
              <Switch checked={showPercent} onCheckedChange={setShowPercent} dir="ltr" />
              <Percent size={16} className={cn(showPercent ? "text-primary-ink" : "text-muted-foreground")} />
            </div>
          </CardHeader>
          <CardContent>
            {
              deviceStats ? (
                <div className="flex flex-col justify-start gap-2">
                  <div className="flex justify-between items-center bg-muted px-2 py-1 rounded-md">
                    <Label>Desktop</Label>
                    <p>{showPercent ? `${deviceStats.desktopPercentage}%` : deviceStats.desktop}</p>
                  </div>
                  <div className="flex justify-between items-center px-2 py-1">
                    <Label>Mobile</Label>
                    <p>{showPercent ? `${deviceStats.mobilePercent}%` : deviceStats.mobile}</p>
                  </div>
                </div>
              ) : (
                <p className="text-muted-foreground">{t("table.analytics.web_analytics.no_data")}</p>
              )
            }
          </CardContent>
      </Card>
    </div>
  )
}

export default WebAnalytics