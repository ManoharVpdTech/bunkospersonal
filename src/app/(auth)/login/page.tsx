"use client";

import { SectionSkeleton } from "@/components/ui/loading-patterns";
import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Fuel,
  Lock,
  Mail,
  Eye,
  EyeOff,
  AlertCircle,
  Building2,
  ShieldCheck,
  Users,
  Layers,
  ArrowRight,
  Copy,
  Check,
  KeyRound,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/lib/auth/AuthContext";
import { ROUTES } from "@/lib/constants/routes";
import { MOCK_AUTH_USERS } from "@/lib/auth/auth-service";

interface DemoAccountItem {
  roleKey: string;
  roleTitle: string;
  name: string;
  email: string;
  password: string;
  plane: "CONTROL" | "WEB";
  focus: string;
  icon: React.ComponentType<{ className?: string }>;
}

const DEMO_ACCOUNTS: DemoAccountItem[] = [
  {
    roleKey: "SUPER_ADMIN",
    roleTitle: "Super Admin",
    name: MOCK_AUTH_USERS["admin@bunkos.com"].user.fullName,
    email: "admin@bunkos.com",
    password: "password123",
    plane: "CONTROL",
    focus: "Platform administration & SaaS tenancy",
    icon: Layers,
  },
  {
    roleKey: "DEALER_OWNER",
    roleTitle: "Dealer / Owner",
    name: MOCK_AUTH_USERS["dealer@highwayfuels.com"].user.fullName,
    email: "dealer@highwayfuels.com",
    password: "password123",
    plane: "WEB",
    focus: "Revenue, financial performance & station oversight",
    icon: Building2,
  },
  {
    roleKey: "STATION_MANAGER",
    roleTitle: "Station Manager",
    name: MOCK_AUTH_USERS["manager@highwayfuels.com"].user.fullName,
    email: "manager@highwayfuels.com",
    password: "password123",
    plane: "WEB",
    focus: "Shift operations, dispensers, inventory & verification",
    icon: ShieldCheck,
  },
  {
    roleKey: "PUMP_OPERATOR",
    roleTitle: "Pump Attendant",
    name: MOCK_AUTH_USERS["attendant@highwayfuels.com"].user.fullName,
    email: "attendant@highwayfuels.com",
    password: "password123",
    plane: "WEB",
    focus: "Meter readings, fuel dispensing & shift submission",
    icon: Users,
  },
];

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, error, clearError } = useAuth();

  const redirectUrl = searchParams.get("redirect");
  const requestedRole = searchParams.get("role");

  const initialMatch = React.useMemo(() => {
    if (!requestedRole) return null;
    return DEMO_ACCOUNTS.find((a) => a.roleKey === requestedRole) || null;
  }, [requestedRole]);

  const [identifier, setIdentifier] = React.useState(() => (initialMatch ? initialMatch.email : ""));
  const [password, setPassword] = React.useState(() => (initialMatch ? initialMatch.password : ""));
  const [showPassword, setShowPassword] = React.useState(false);
  const [rememberMe, setRememberMe] = React.useState(true);
  const [fieldErrors, setFieldErrors] = React.useState<{ identifier?: string; password?: string }>({});
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [copiedEmail, setCopiedEmail] = React.useState<string | null>(null);
  const [activeAccountFill, setActiveAccountFill] = React.useState<string | null>(() => (initialMatch ? initialMatch.email : null));

  const validate = (): boolean => {
    const errors: { identifier?: string; password?: string } = {};
    if (!identifier.trim()) {
      errors.identifier = "Email or username is required.";
    }
    if (!password) {
      errors.password = "Password is required.";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();

    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const res = await login({ identifier, password, rememberMe });
      const targetRoute = redirectUrl || res.landingRoute || ROUTES.HOME;
      router.push(targetRoute);
    } catch {
      // Error is caught by AuthContext and displayed in the alert
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUseAccount = (acc: DemoAccountItem) => {
    setIdentifier(acc.email);
    setPassword(acc.password);
    setActiveAccountFill(acc.email);
    setFieldErrors({});
    clearError();
  };

  const handleCopyEmail = (email: string) => {
    navigator.clipboard.writeText(email);
    setCopiedEmail(email);
    setTimeout(() => {
      setCopiedEmail((prev) => (prev === email ? null : prev));
    }, 2000);
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-4xl space-y-6">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="flex size-12 items-center justify-center text-primary">
            <Fuel className="size-10" strokeWidth={1.5} />
          </div>
          <div className="space-y-0.5">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Bunk<span className="text-primary font-semibold">OS</span>
            </h1>
            <p className="text-sm text-muted-foreground">
              Fuel station management
            </p>
          </div>
        </div>

        {/* Main Grid: Sign In + Demo accounts */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Sign In Form (7 cols on lg) */}
          <div className="lg:col-span-6 space-y-4">
            <Card className="border-border shadow-sm">
              <CardHeader className="space-y-1 pb-4">
                <CardTitle className="text-lg font-semibold text-foreground">
                  Sign in
                </CardTitle>
                <CardDescription className="text-xs">
                  Use the email and password for your BunkOS account
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-4">
                {redirectUrl && (
                  <div className="rounded-md border border-amber-200 dark:border-amber-900/50 bg-amber-50/50 dark:bg-amber-950/20 p-2.5 flex items-start gap-2 text-xs text-amber-900 dark:text-amber-200">
                    <Info className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-xs">Authentication Required</p>
                      <p className="text-xs text-muted-foreground">
                        Please sign in to proceed to your requested destination.
                      </p>
                    </div>
                  </div>
                )}

                {error && (
                  <Alert variant="destructive" className="py-2.5">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle className="text-xs">Authentication Failed</AlertTitle>
                    <AlertDescription className="text-xs">
                      {error.message}
                    </AlertDescription>
                  </Alert>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  {/* Identifier Field */}
                  <div className="space-y-1.5">
                    <Label htmlFor="identifier" required>
                      Email or Username
                    </Label>
                    <Input
                      id="identifier"
                      type="text"
                      autoComplete="username"
                      placeholder="e.g. dealer@highwayfuels.com"
                      leftIcon={<Mail className="h-4 w-4" />}
                      value={identifier}
                      onChange={(e) => {
                        setIdentifier(e.target.value);
                        if (fieldErrors.identifier) setFieldErrors((prev) => ({ ...prev, identifier: undefined }));
                      }}
                      error={Boolean(fieldErrors.identifier)}
                      disabled={isSubmitting}
                    />
                    {fieldErrors.identifier && (
                      <p className="text-xs text-destructive font-medium">
                        {fieldErrors.identifier}
                      </p>
                    )}
                  </div>

                  {/* Password Field */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="password" required>
                        Password
                      </Label>
                      <Link
                        href={ROUTES.FORGOT_PASSWORD}
                        className="text-xs text-primary hover:underline font-medium"
                        tabIndex={0}
                      >
                        Forgot password?
                      </Link>
                    </div>
                    <div className="relative flex items-center">
                      <Input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        placeholder="••••••••"
                        leftIcon={<Lock className="h-4 w-4" />}
                        rightIcon={
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="text-muted-foreground hover:text-foreground focus:outline-none p-1 cursor-pointer"
                            aria-label={showPassword ? "Hide password" : "Show password"}
                          >
                            {showPassword ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        }
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: undefined }));
                        }}
                        error={Boolean(fieldErrors.password)}
                        disabled={isSubmitting}
                      />
                    </div>
                    {fieldErrors.password && (
                      <p className="text-xs text-destructive font-medium">
                        {fieldErrors.password}
                      </p>
                    )}
                  </div>

                  {/* Remember me checkbox */}
                  <div className="flex items-center space-x-2 pt-0.5">
                    <Checkbox
                      id="remember-me"
                      checked={rememberMe}
                      onCheckedChange={(val) => setRememberMe(Boolean(val))}
                      disabled={isSubmitting}
                    />
                    <label
                      htmlFor="remember-me"
                      className="text-xs text-muted-foreground select-none cursor-pointer font-medium"
                    >
                      Remember this device
                    </label>
                  </div>

                  {/* Submit Button */}
                  <Button
                    type="submit"
                    className="w-full font-semibold text-xs h-9.5 gap-2"
                    loading={isSubmitting}
                    disabled={isSubmitting}
                  >
                    <span>Sign in</span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* Right Column: Demo accounts Directory (5 cols on lg) */}
          <div className="lg:col-span-6 space-y-3">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-1.5">
                <KeyRound className="h-4 w-4 text-primary" />
                <h3 className="text-sm font-semibold text-foreground">Demo accounts</h3>
              </div>
              <span className="text-xs text-muted-foreground">Choose an account to fill in the form</span>
            </div>

            <div className="space-y-2.5">
              {DEMO_ACCOUNTS.map((acc) => {
                const Icon = acc.icon;
                const isSelected = activeAccountFill === acc.email;
                const isCopied = copiedEmail === acc.email;

                return (
                  <Card
                    key={acc.email}
                    className={`border transition-colors ${
                      isSelected
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/40 bg-card"
                    }`}
                  >
                    <div className="p-3.5 space-y-2">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2">
                          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-muted text-primary shrink-0">
                            <Icon className="h-4 w-4" />
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <h4 className="text-xs font-semibold text-foreground leading-tight">
                                {acc.roleTitle}
                              </h4>
                              <Badge
                                variant={acc.plane === "CONTROL" ? "secondary" : "outline"}
                                size="sm"
                                className="text-xs px-1 py-0"
                              >
                                {acc.plane}
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground">{acc.name}</p>
                          </div>
                        </div>

                        <Button
                          type="button"
                          size="sm"
                          variant={isSelected ? "default" : "outline"}
                          className="h-7 px-2.5 text-xs font-semibold gap-1 shrink-0"
                          onClick={() => handleUseAccount(acc)}
                        >
                          {isSelected ? (
                            <>
                              <Check className="h-3 w-3" />
                              <span>Selected</span>
                            </>
                          ) : (
                            <span>Use account</span>
                          )}
                        </Button>
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 pt-1 border-t border-border/40 text-xs font-mono">
                        <div className="flex items-center gap-1.5 text-muted-foreground truncate">
                          <span className="text-foreground font-medium select-all truncate">{acc.email}</span>
                          <button
                            type="button"
                            onClick={() => handleCopyEmail(acc.email)}
                            className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer shrink-0"
                            title="Copy email"
                          >
                            {isCopied ? (
                              <Check className="h-3 w-3 text-emerald-600" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                          </button>
                        </div>
                        <div className="flex items-center gap-1 text-muted-foreground shrink-0 text-xs">
                          <span>pwd:</span>
                          <code className="bg-muted px-1.5 py-0.5 rounded text-foreground font-semibold">
                            {acc.password}
                          </code>
                        </div>
                      </div>

                      <p className="text-xs text-muted-foreground leading-tight">
                        {acc.focus}
                      </p>
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-xs text-muted-foreground">
          BunkOS SaaS Platform • Secure Station Telemetry & Compliance
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background p-4">
          <div className="w-full max-w-md"><SectionSkeleton form rows={2} /></div>
        </div>
      }
    >
      <LoginFormContent />
    </React.Suspense>
  );
}
