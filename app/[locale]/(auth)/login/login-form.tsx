"use client";

import { Coffee, Loader2 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useRouter } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { LanguageSwitcher } from "@/frontend/components/shared/language-switcher";
import { Alert, AlertDescription } from "@/frontend/components/ui/alert";
import { Button } from "@/frontend/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/frontend/components/ui/card";
import { Input } from "@/frontend/components/ui/input";
import { Label } from "@/frontend/components/ui/label";
import { authClient } from "@/lib/auth-client";
import { safeRedirectPath, stripLocale } from "@/lib/safe-redirect";

export function LoginForm() {
  const router = useRouter();
  const t = useTranslations("Login");
  const params = useSearchParams();
  const [error, setError] = useState<keyof typeof import("@/messages/en.json").Login.errors | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const identifier = String(form.get("email")).trim();
    const password = String(form.get("password"));
    if (!identifier) return setError("identifierRequired");
    if (!password) return setError("passwordRequired");
    setPending(true);
    setError(null);
    const { error } = await authClient.signIn.email({
      email: identifier,
      password,
    });
    if (error) {
      setPending(false);
      setError(
        error.code === "FAILED_TO_CREATE_SESSION"
          ? "deactivated"
          : error.code === "INVALID_EMAIL_OR_PASSWORD" || error.code === "INVALID_EMAIL" || error.status === 401
            ? "wrongCredentials"
            : "failed",
      );
      return;
    }
    router.replace(stripLocale(safeRedirectPath(params.get("next"), window.location.origin)));
    router.refresh();
  }

  return (
    <Card className="w-full max-w-sm">
      <CardHeader className="text-center">
        <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <Coffee className="size-6" />
        </div>
        <CardTitle className="text-xl">{t("title")}</CardTitle>
        <CardDescription>{t("description")}</CardDescription>
      </CardHeader>
      <CardContent>
        {/* method="post": if JavaScript hasn't loaded yet, the browser must not put the password in the URL. */}
        <form noValidate method="post" onSubmit={onSubmit} className="grid gap-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{t(`errors.${error}`)}</AlertDescription>
            </Alert>
          )}
          <div className="grid gap-2">
            <Label htmlFor="email">{t("email")}</Label>
            <Input id="email" name="email" type="text" autoCapitalize="none" spellCheck={false} autoComplete="username" required autoFocus />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="password">{t("password")}</Label>
            <Input id="password" name="password" type="password" autoComplete="current-password" required />
          </div>
          <Button type="submit" disabled={pending} className="h-11">
            {pending && <Loader2 className="animate-spin" />} {pending ? t("pending") : t("submit")}
          </Button>
        </form>
        <div className="mt-4 flex justify-center">
          <LanguageSwitcher />
        </div>
      </CardContent>
    </Card>
  );
}
