import { useEffect, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import {
  ArrowLeftToLine,
  ChevronDownIcon,
  Eye,
  EyeOff,
  Loader,
  Mail,
  Phone,
} from "lucide-react";
import GoogleSignInButton from "@/components/GoogleSignInButton";
import { useTranslation } from "react-i18next";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Dialog } from "@/components/ui/dialog";
import PhoneVerification from "@/components/PhoneVerification";
import { SelectLabel } from "@radix-ui/react-select";
import { countries } from "@/types/constants";
import { FieldErrors, isPasswordError } from "@/types/auth";
import type { PasswordError } from "@/types/auth";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

const hasErrors = (e: FieldErrors) => Object.values(e).some(Boolean);

function validateForm(v: {
  isLogin: boolean;
  usePhone: boolean;
  email: string;
  password: string;
  passwordConfirm: string;
  fullName: string;
  phone: { countryCode: string; number: string };
}): FieldErrors {
  const e: FieldErrors = {};

  if (v.usePhone) {
    if (!v.phone.countryCode || !v.phone.number)
      e.phoneError = "required_fields_error";
  } else if (!v.email) {
    e.emailError = "required_fields_error";
  }

  if ((!v.usePhone || !v.isLogin) && !v.password)
    e.passwordError = "required_fields_error";

  if (!v.isLogin) {
    if (!v.fullName.trim()) e.fullNameError = "full_name_error";
    if (v.password !== v.passwordConfirm)
      e.passwordConfirmError = "passwords_do_not_match";
  }

  return e;
}

const Auth = () => {
  const { t } = useTranslation("auth");
  const lang = localStorage.getItem("language") || "en";
  const [isLogin, setIsLogin] = useState(true);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [loading, setLoading] = useState(false);

  const [errors, setErrors] = useState<FieldErrors>({});
  const [showPasswordRules, setShowPasswordRules] = useState<boolean>(false);
  const [peakPassword, setPeakPassword] = useState<boolean>(false);

  const clearError = (...keys: (keyof FieldErrors)[]) =>
    setErrors((prev) => {
      const next = { ...prev };
      keys.forEach((k) => delete next[k]);
      return next;
    });

  const { signIn, signUp, user, signInWithGoogle } = useAuth();

  const [usePhone, setUsePhone] = useState(false);
  const [verifyingPhone, setVerifyingPhone] = useState(false);
  const [phone, setPhone] = useState({
    countryCode: "",
    number: "",
  });

  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!isLogin) {
      setUsePhone(false);
    }
  }, [isLogin]);

  // Redirect if already logged in
  if (user) {
    const from = location.state?.from?.pathname || "/";
    navigate(from, { replace: true });
    return null;
  }

  const handleAuthError = (error: FieldErrors) => {
    setErrors(error);

    switch (error.formError) {
      case undefined:
        if (!hasErrors(error)) toast.error(t("unknown_error"));
        break;
      case "user_not_found":
        toast.warning(t("user_not_found"), {
          icon: <ArrowLeftToLine size={16} />,
          action: {
            label: t("signup_action"),
            onClick: () => setIsLogin(false),
          },
        });
        break;
      case "user_exists":
        toast.warning(t("user_exists"), {
          icon: <ArrowLeftToLine size={16} />,
          action: {
            label: t("login_action"),
            onClick: () => setIsLogin(true),
          },
        });
        break;
      case "password_too_short":
        toast.warning(t("password_too_short"));
        break;
      case "password_too_long":
        toast.warning(t("password_too_long"));
        break;
      default:
        toast.error(t(error.formError));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const clientErrors = validateForm({
      isLogin,
      usePhone,
      email,
      password,
      passwordConfirm,
      fullName,
      phone,
    });

    if (hasErrors(clientErrors)) {
      setErrors(clientErrors);
      return;
    }

    setErrors({});
    setLoading(true);

    try {
      const method = usePhone ? "phone" : "email";

      const result = isLogin
        ? await signIn(
            usePhone ? null : email,
            password,
            usePhone ? phone : null,
            method,
          )
        : await signUp(
            usePhone ? null : email,
            password,
            fullName,
            passwordConfirm,
            usePhone ? phone : null,
            method,
          );

      if (result.error) {
        console.log(JSON.stringify(result.error));
        if (
          result.error instanceof Error &&
          result.error.message === "Invalid login credentials"
        ) {
          toast.error(t("invalid_credentials"));
        } else {
          handleAuthError(result.error);
        }

        if (isPasswordError(result.error)) {
          setShowPasswordRules(true);
        }
        return;
      }
      if (usePhone) {
        if (!isLogin) toast.success(t("phone_signup_success"));
        setVerifyingPhone(true);
      } else if (isLogin) {
        if (result.data == "otp_sent") {
          toast.success(t("otp_sent"));
          navigate("/confirm-email", {
            state: {
              email,
              password,
              method: "signIn",
            },
            replace: true,
          });
          return;
        }
        toast.success(t("login_success"));
        navigate(location.state?.from?.pathname || "/", { replace: true });
      } else {
        toast.success(t("signup_success"));
        navigate("/confirm-email", {
          state: {
            email,
            password,
            function: "signup",
          },
          replace: true,
        });
      }
    } catch (error: unknown) {
      console.error("Auth error:", error);
      toast.error(t("unexpected_error"));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    signInWithGoogle();
  };

  const handlePhone = ({
    number: phone,
    countryCode: code,
  }: {
    number: string;
    countryCode: string;
  }) => {
    setPhone({
      number: phone,
      countryCode: code,
    });
  };

  const hanldePhoneChange = (val: string) => {
    const digits = val.replace(/\D/g, "");

    handlePhone({
      ...phone,
      number: digits,
    });
  };

  const handleCountryChange = (code: string) => {
    handlePhone({
      ...phone,
      countryCode: code,
    });
  };

  return (
    <div className="auth-backdrop flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        {/* Header */}
        <div className="flex justify-center">
          <Link
            to="/"
            className="rounded-lg p-1 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          >
            <img
              src="/application_logo_cut.png"
              className="h-10"
              alt="Khedemtak"
            />
          </Link>
        </div>
        <Card className="relative z-10 shadow-lg">
          <CardHeader className="space-y-1.5 pb-4 text-center">
            <CardTitle className="text-2xl">
              {isLogin ? t("login_title") : t("signup_title")}
            </CardTitle>
            <CardDescription>
              {isLogin ? t("login_description") : t("signup_description")}
            </CardDescription>
          </CardHeader>
          <div className="px-6 pb-2">
            <div
              role="group"
              aria-label={`${t("phone")} / ${t("email")}`}
              className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1"
            >
              <button
                type="button"
                aria-pressed={usePhone}
                disabled={!isLogin}
                onClick={() => isLogin && setUsePhone(true)}
                className={cn(
                  "flex h-9 items-center justify-center gap-2 rounded-md text-sm font-medium transition-all focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
                  usePhone
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Phone className="size-4" />
                {t("phone")}
              </button>
              <button
                type="button"
                aria-pressed={!usePhone}
                onClick={() => setUsePhone(false)}
                className={cn(
                  "flex h-9 items-center justify-center gap-2 rounded-md text-sm font-medium transition-all focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                  !usePhone
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Mail className="size-4" />
                {t("email")}
              </button>
            </div>
          </div>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4 text-start">
              {!isLogin && (
                <div className="space-y-2">
                  <Label htmlFor="fullName">{t("full_name")}</Label>
                  <Input
                    id="fullName"
                    type="text"
                    placeholder={t("full_name_placeholder")}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required={!isLogin}
                  />

                  {errors.fullNameError && (
                    <p id="fullname-error" className="text-sm text-destructive">
                      {t(errors.fullNameError)}
                    </p>
                  )}
                </div>
              )}

              <div className="space-y-2">
                {usePhone ? (
                  <>
                    <Label htmlFor="phone">{t("phone")}</Label>
                    <div className="flex items-center gap-1 md:gap-4">
                      <Select
                        value={phone.countryCode}
                        onValueChange={(e) => handleCountryChange(e)}
                        dir="ltr"
                      >
                        <SelectTrigger className="w-32.5">
                          <SelectValue placeholder={t("code")} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            <SelectLabel>{t("code")}</SelectLabel>
                            {countries.map((c) => (
                              <SelectItem key={c.code} value={c.code}>
                                <div className="flex items-center gap-2">
                                  {c.label}
                                </div>
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>

                      <Input
                        type="tel"
                        value={phone.number}
                        onChange={(e) => hanldePhoneChange(e.target.value)}
                        placeholder="599123456"
                        dir="ltr"
                        className="text-start"
                        aria-label={t("phone")}
                      />
                    </div>

                    {errors.phoneError && (
                      <p id="phone-error" className="text-sm text-destructive">
                        {t(errors.phoneError)}
                      </p>
                    )}
                  </>
                ) : (
                  <>
                    <Label htmlFor="email">{t("email")}</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder={t("email_placeholder")}
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        clearError("emailError", "formError");
                      }}
                      aria-invalid={!!errors.emailError}
                      aria-describedby={
                        errors.emailError ? "email-error" : undefined
                      }
                      required
                    />
                    {errors.emailError && (
                      <p id="email-error" className="text-sm text-destructive">
                        {t(errors.emailError)}
                      </p>
                    )}
                  </>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">{t("password")}</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={peakPassword ? "text" : "password"}
                    placeholder={t("password_placeholder")}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    aria-invalid={!!errors.passwordError}
                    aria-describedby={errors.passwordError ? "password-error" : undefined}
                    className="pe-11"
                    required
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    className="absolute end-1 top-1/2 -translate-y-1/2 text-muted-foreground"
                    aria-label={t("show_password")}
                    aria-pressed={peakPassword}
                    onClick={() => setPeakPassword((prev) => !prev)}
                  >
                    {peakPassword ? <EyeOff /> : <Eye />}
                  </Button>
                </div>

                {!isLogin && (
                  <Collapsible
                    className="rounded-md data-[state=open]:bg-muted transition-all"
                    open={showPasswordRules}
                    onOpenChange={setShowPasswordRules}
                  >
                    <CollapsibleTrigger className="group w-full" asChild>
                      <Button type="button" variant="ghost">
                        <p className="text-xs">
                          {t("password_rules.show_rules")}
                        </p>
                        <ChevronDownIcon className="ms-auto group-data-[state=open]:rotate-180 transition-transform" />
                      </Button>
                    </CollapsibleTrigger>
                    <CollapsibleContent className="flex flex-col items-start gap-2 p-2.5 pt-0 text-sm transition-all">
                      <ul className="text-xs text-muted-foreground list-disc list-inside px-2">
                        <li>{t("password_rules.numbers")}</li>
                        <li>{t("password_rules.symbol")}</li>
                        <li>{t("password_rules.capital")}</li>
                        <li>{t("password_rules.lower")}</li>
                        <li>{t("password_rules.length")}</li>
                      </ul>
                    </CollapsibleContent>
                  </Collapsible>
                )}
                {errors.passwordError && (
                  <p id="password-error" className="text-sm text-destructive">
                    {t(errors.passwordError)}
                  </p>
                )}
              </div>

              {!isLogin && (
                <div className="space-y-2">
                  <Label htmlFor="passwordConfirm">{t("confirm_password")}</Label>
                  <div className="relative">
                    <Input
                      id="passwordConfirm"
                      type={peakPassword ? "text" : "password"}
                      placeholder={t("password_placeholder")}
                      value={passwordConfirm}
                      onChange={(e) => setPasswordConfirm(e.target.value)}
                      aria-invalid={!!errors.passwordConfirmError}
                      aria-describedby={errors.passwordConfirmError ? "password-confirm-error" : undefined}
                      className="pe-11"
                      required
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      className="absolute end-1 top-1/2 -translate-y-1/2 text-muted-foreground"
                      aria-label={t("show_password")}
                      aria-pressed={peakPassword}
                      onClick={() => setPeakPassword((prev) => !prev)}
                    >
                      {peakPassword ? <EyeOff /> : <Eye />}
                    </Button>
                  </div>
                  {errors.passwordConfirmError && (
                    <p id="password-confirm-error" className="text-sm text-destructive">
                      {t(errors.passwordConfirmError)}
                    </p>
                  )}
                </div>
              )}
              {isLogin && !usePhone && (
                <Link
                  to="/forgot-password"
                  className="-mt-1 ms-auto block w-fit text-sm font-medium text-primary-ink hover:underline"
                >
                  {t("forgot_password")}
                </Link>
              )}

              <Button
                type="submit"
                className="w-full"
                size="lg"
                disabled={loading}
              >
                {loading
                  ? t("processing")
                  : isLogin
                    ? t("login_button")
                    : t("signup_button")}
              </Button>
            </form>

            <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              {t("or")}
              <span className="h-px flex-1 bg-border" />
            </div>

            <GoogleSignInButton singInFn={handleGoogleSignIn} />

            <div className="mt-6 border-t pt-5 text-center">
              <p className="text-sm text-muted-foreground">
                {isLogin ? t("no_account") : t("have_account")}
                <button
                  type="button"
                  onClick={() => setIsLogin(!isLogin)}
                  className="ms-1.5 font-semibold text-primary-ink hover:underline"
                  disabled={loading}
                >
                  {isLogin ? t("switch_to_signup") : t("switch_to_login")}
                </button>
              </p>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-center">
          <LanguageSwitcher />
        </div>
      </div>

      <Dialog open={verifyingPhone}>
        <PhoneVerification phone={phone} password={password} />
      </Dialog>
    </div>
  );
};

export default Auth;
