import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Menu,
  LogOut,
  PlusCircle,
  Plus,
  Search,
  Info,
  Shield,
  MessageCircle,
  CalendarDays,
  Home,
  UserRound,
} from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

import { useRealTimeNotifications } from "@/hooks/useRealTimeNotifications";
import { useProfile } from "@/hooks/useProfile";
import LanguageSwitcher from "./LanguageSwitcher";
import { Avatar, AvatarImage } from "./ui/avatar";
import { GeneratedAvatar } from "./GeneratedAvatar";
import { useIsAdmin } from "@/hooks/useAdminFunctionality";
import { useChat } from "@/contexts/ChatContext";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";
import { useReservationsContext } from "@/contexts/ReservationsContext";

/** Small count bubble for icons (unread chats, new reservations). */
const CountBadge = ({ count }: { count: number }) =>
  count > 0 ? (
    <span className="absolute -end-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold leading-none text-white ring-2 ring-background">
      {count > 99 ? "99+" : count}
    </span>
  ) : null;

const Navigation = () => {
  const { t } = useTranslation("navbar");
  const lang = localStorage.getItem("language") || "en";
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { unreadCount } = useChat();

  const { profile } = useProfile();

  // Enable real-time notifications
  useRealTimeNotifications();

  const admin = useIsAdmin();
  const isServiceProvider = profile?.is_service_provider || false;
  const path = location.pathname;
  const isCheckoutFlow = path.startsWith("/subscription-starter");

  // Section match, so /find-service/123 still highlights "Find service"
  const isActive = (to: string) =>
    to === "/" ? path === "/" : path === to || path.startsWith(`${to}/`);
  const isChatActive = path === "/convos" || path.startsWith("/chat");

  // The bottom tab bar would cover the chat composer / auth forms
  const showTabBar =
    !isCheckoutFlow &&
    !path.startsWith("/chat") &&
    !path.startsWith("/auth") &&
    !path.startsWith("/admin");

  const handleSignOut = () => {
    signOut().then(() => navigate("/", { replace: true }));
    setIsOpen(false);
  };

  const closeMenu = () => setIsOpen(false);

  /** Desktop text link: soft pill when active. */
  const NavItem = ({
    to,
    icon: Icon,
    label,
    disabled,
  }: {
    to: string;
    icon: React.ElementType;
    label: string;
    disabled?: boolean;
  }) => (
    <Link
      to={to}
      aria-current={isActive(to) ? "page" : undefined}
      onClick={disabled ? (e) => e.preventDefault() : undefined}
      tabIndex={disabled ? -1 : undefined}
      className={cn(
        "flex h-9 items-center gap-2 rounded-md px-3 text-sm font-medium transition-colors",
        isActive(to)
          ? "bg-accent text-accent-foreground"
          : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      <Icon className="size-4" />
      {label}
    </Link>
  );

  /** Row in the mobile sheet menu. */
  const MenuItem = ({
    to,
    icon: Icon,
    label,
    count = 0,
  }: {
    to: string;
    icon: React.ElementType;
    label: string;
    count?: number;
  }) => (
    <Link
      to={to}
      onClick={closeMenu}
      aria-current={isActive(to) ? "page" : undefined}
      className={cn(
        "flex h-11 items-center gap-3 rounded-md px-3 text-base font-medium transition-colors",
        isActive(to)
          ? "bg-accent text-accent-foreground"
          : "text-foreground hover:bg-muted",
      )}
    >
      <Icon className="size-5 shrink-0" />
      <span className="flex-1">{label}</span>
      {count > 0 && (
        <span className="rounded-full bg-destructive px-2 py-0.5 text-xs font-semibold text-white">
          {count}
        </span>
      )}
    </Link>
  );

  const ProfileAvatar = ({ className }: { className?: string }) =>
    profile?.profile_image_url ? (
      <Avatar className={className}>
        <AvatarImage src={profile.profile_image_url} />
      </Avatar>
    ) : (
      <GeneratedAvatar
        seed={profile?.full_name}
        variant="initials"
        className={className}
      />
    );

  const ReservationsIcon = () => {
    const { unseenCount } = useReservationsContext();
    if (!isServiceProvider) return null;
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <Link
            to="/reservations-calendar"
            aria-label={t("reservations")}
            className={cn(
              "relative flex size-9 items-center justify-center rounded-md transition-colors",
              isActive("/reservations-calendar")
                ? "bg-accent text-accent-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <CalendarDays className="size-5" />
            <CountBadge count={unseenCount} />
          </Link>
        </TooltipTrigger>
        <TooltipContent>{t("reservations")}</TooltipContent>
      </Tooltip>
    );
  };

  const ReservationsMenuItem = () => {
    const { unseenCount } = useReservationsContext();
    if (!isServiceProvider) return null;
    return (
      <MenuItem
        to="/reservations-calendar"
        icon={CalendarDays}
        label={t("reservations")}
        count={unseenCount}
      />
    );
  };

  /** Mobile bottom tab. */
  const Tab = ({
    to,
    icon: Icon,
    label,
    active,
    count = 0,
  }: {
    to: string;
    icon: React.ElementType;
    label: string;
    active: boolean;
    count?: number;
  }) => (
    <Link
      to={to}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors",
        active ? "text-primary-ink" : "text-muted-foreground",
      )}
    >
      <span
        className={cn(
          "relative flex h-7 w-12 items-center justify-center rounded-full transition-colors",
          active && "bg-accent",
        )}
      >
        <Icon className="size-5" strokeWidth={active ? 2.25 : 2} />
        <CountBadge count={count} />
      </span>
      <span className="max-w-full truncate px-1">{label}</span>
    </Link>
  );

  return (
    <>
      <nav
        className={cn(
          "sticky top-0 z-50 bg-background/85 backdrop-blur-md supports-backdrop-filter:bg-background/70",
          isCheckoutFlow ? "border-none" : "border-b border-border/70",
        )}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-14 items-center justify-between gap-4 md:h-16">
            {/* Logo */}
            <Link to="/" className="flex shrink-0 items-center">
              <img
                src="/application_logo_cut.png"
                className="h-7 md:h-8"
                alt="Khedemtak"
              />
            </Link>

            {/* Desktop Navigation */}
            {!isCheckoutFlow && (
              <div className="hidden items-center gap-1 md:flex">
                <NavItem to="/find-service" icon={Search} label={t("find_service")} />
                <NavItem
                  to="/post-service"
                  icon={PlusCircle}
                  label={t("add_service")}
                  disabled={path.startsWith("/post-service")}
                />
                <NavItem to="/about" icon={Info} label={t("about")} />
                {admin.isAdmin && (
                  <NavItem to="/admin" icon={Shield} label={t("admin_panel")} />
                )}
              </div>
            )}

            {/* Desktop auth section */}
            <div className="hidden items-center gap-1 md:flex">
              {user ? (
                <>
                  {!isCheckoutFlow && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Link
                          to="/convos"
                          aria-label={t("conversations")}
                          className={cn(
                            "relative flex size-9 items-center justify-center rounded-md transition-colors",
                            isChatActive
                              ? "bg-accent text-accent-foreground"
                              : "text-muted-foreground hover:bg-muted hover:text-foreground",
                          )}
                        >
                          <MessageCircle className="size-5" />
                          <CountBadge count={unreadCount} />
                        </Link>
                      </TooltipTrigger>
                      <TooltipContent>{t("conversations")}</TooltipContent>
                    </Tooltip>
                  )}
                  <ReservationsIcon />
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Link
                        to="/account"
                        aria-label={t("account")}
                        className={cn(
                          "ms-1 rounded-full ring-2 ring-offset-2 ring-offset-background transition-shadow",
                          isActive("/account")
                            ? "ring-primary"
                            : "ring-transparent hover:ring-border",
                        )}
                      >
                        <ProfileAvatar className="size-8" />
                      </Link>
                    </TooltipTrigger>
                    <TooltipContent>{t("account")}</TooltipContent>
                  </Tooltip>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-9 text-muted-foreground"
                        onClick={handleSignOut}
                        aria-label={t("logout")}
                      >
                        <LogOut />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>{t("logout")}</TooltipContent>
                  </Tooltip>
                </>
              ) : (
                <Button asChild size="sm" className="h-9 px-4">
                  <Link to="/auth">{t("login")}</Link>
                </Button>
              )}
              <div className="ms-1">
                <LanguageSwitcher />
              </div>
            </div>

            {/* Mobile: menu sheet for everything that isn't in the tab bar */}
            {!isCheckoutFlow && (
              <div className="md:hidden">
                <Sheet open={isOpen} onOpenChange={setIsOpen}>
                  <SheetTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={t("menu")}
                    >
                      <Menu className="size-5" />
                    </Button>
                  </SheetTrigger>
                  <SheetContent
                    side={lang === "ar" ? "left" : "right"}
                    className="flex w-72 flex-col gap-0 p-4 pt-12 sm:w-80"
                  >
                    <SheetTitle className="sr-only">{t("menu")}</SheetTitle>

                    {user && (
                      <Link
                        to="/account"
                        onClick={closeMenu}
                        className="mb-3 flex items-center gap-3 rounded-lg bg-muted/60 p-3 transition-colors hover:bg-muted"
                      >
                        <ProfileAvatar className="size-10" />
                        <div className="min-w-0">
                          <p className="truncate font-semibold">
                            {profile?.full_name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {t("account")}
                          </p>
                        </div>
                      </Link>
                    )}

                    <div className="flex flex-col gap-1">
                      <MenuItem to="/find-service" icon={Search} label={t("find_service")} />
                      <MenuItem to="/post-service" icon={PlusCircle} label={t("add_service")} />
                      {user && (
                        <MenuItem
                          to="/convos"
                          icon={MessageCircle}
                          label={t("conversations")}
                          count={unreadCount}
                        />
                      )}
                      {user && <ReservationsMenuItem />}
                      <MenuItem to="/about" icon={Info} label={t("about")} />
                      {admin.isAdmin && (
                        <MenuItem to="/admin" icon={Shield} label={t("admin_panel")} />
                      )}
                    </div>

                    <div className="mt-auto flex flex-col gap-3 border-t pt-4">
                      <LanguageSwitcher />
                      {user ? (
                        <Button
                          variant="ghost"
                          onClick={handleSignOut}
                          className="w-full justify-start text-muted-foreground"
                        >
                          <LogOut />
                          {t("logout")}
                        </Button>
                      ) : (
                        <Button asChild className="w-full">
                          <Link to="/auth" onClick={closeMenu}>
                            {t("login")}
                          </Link>
                        </Button>
                      )}
                    </div>
                  </SheetContent>
                </Sheet>
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* Mobile bottom tab bar. Rendered outside <nav>: backdrop-filter there
          would make `fixed` position relative to the header instead of the
          viewport. */}
      {showTabBar && (
        <div
          className="mobile-tabbar fixed inset-x-0 bottom-0 z-40 border-t border-border/70 bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
          role="navigation"
          aria-label={t("menu")}
        >
          <div className="mx-auto flex h-16 max-w-md items-stretch">
            <Tab to="/" icon={Home} label={t("home")} active={isActive("/")} />
            <Tab
              to="/find-service"
              icon={Search}
              label={t("search")}
              active={isActive("/find-service")}
            />
            <Link
              to="/post-service"
              aria-label={t("add_service")}
              className="flex flex-1 items-center justify-center"
            >
              <span className="flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md transition-transform active:scale-95">
                <Plus className="size-6" strokeWidth={2.5} />
              </span>
            </Link>
            {user ? (
              <>
                <Tab
                  to="/convos"
                  icon={MessageCircle}
                  label={t("chats")}
                  active={isChatActive}
                  count={unreadCount}
                />
                <Tab
                  to="/account"
                  icon={UserRound}
                  label={t("account")}
                  active={isActive("/account")}
                />
              </>
            ) : (
              <>
                <Tab to="/about" icon={Info} label={t("about")} active={isActive("/about")} />
                <Tab to="/auth" icon={UserRound} label={t("login")} active={false} />
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default Navigation;
