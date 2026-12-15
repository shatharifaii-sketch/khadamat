import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/** Search box that sends the user to /find-service?q=… */
const HomeSearch = ({ className }: { className?: string }) => {
  const { t } = useTranslation("home");
  const navigate = useNavigate();
  const [q, setQ] = useState("");

  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        const term = q.trim();
        navigate(term ? `/find-service?q=${encodeURIComponent(term)}` : "/find-service");
      }}
      className={cn(
        "flex w-full items-center gap-2 rounded-xl border bg-card p-1.5 shadow-md",
        className,
      )}
    >
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute start-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t("hero.search_placeholder")}
          aria-label={t("hero.search_placeholder")}
          className="h-11 border-0 bg-transparent ps-10 text-base shadow-none focus-visible:ring-0 [&::-webkit-search-cancel-button]:hidden"
        />
      </div>
      <Button type="submit" className="h-11 px-5">
        {t("hero.search_button")}
      </Button>
    </form>
  );
};

export default HomeSearch;
