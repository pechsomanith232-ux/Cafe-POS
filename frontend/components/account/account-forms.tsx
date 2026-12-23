"use client";

import { useId, useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { setMyPin } from "@/app/[locale]/(app)/actions";
import { Button } from "@/frontend/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/frontend/components/ui/card";
import { Input } from "@/frontend/components/ui/input";
import { Label } from "@/frontend/components/ui/label";
import { authClient } from "@/lib/auth-client";

/** Change your own password; other devices are signed out. Used on /account and in My Profile. */
export function PasswordForm() {
  const t = useTranslations("Profile.password");
  const locale = useLocale();
  const id = useId();
  async function changePassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    const form = new FormData(formEl);
    const newPassword = String(form.get("newPassword"));
    if (newPassword !== String(form.get("confirm"))) {
      toast.error(t("mismatch"));
      return;
    }
    const { error } = await authClient.changePassword({
      currentPassword: String(form.get("currentPassword")),
      newPassword,
      revokeOtherSessions: true,
    });
    if (error) toast.error(locale === "en" ? error.message ?? t("failed") : t("failed"));
    else {
      toast.success(t("changed"));
      formEl.reset();
    }
  }
  return (
    <form onSubmit={changePassword} className="grid gap-3">
      <div className="grid gap-1.5">
        <Label htmlFor={`${id}-current`}>{t("current")}</Label>
        <Input id={`${id}-current`} name="currentPassword" type="password" autoComplete="current-password" required />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor={`${id}-new`}>{t("new")}</Label>
        <Input id={`${id}-new`} name="newPassword" type="password" minLength={8} autoComplete="new-password" required />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor={`${id}-confirm`}>{t("repeat")}</Label>
        <Input id={`${id}-confirm`} name="confirm" type="password" minLength={8} autoComplete="new-password" required />
      </div>
      <Button type="submit">{t("submit")}</Button>
    </form>
  );
}

/** Set your own manager PIN (4–6 digits). */
export function PinForm() {
  const t = useTranslations("Profile.pin");
  const id = useId();
  const [pending, startTransition] = useTransition();
  const [pin, setPin] = useState("");
  return (
    <form
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const r = await setMyPin(pin);
          if (r.ok) {
            toast.success(t("saved"));
            setPin("");
          } else toast.error(r.error);
        });
      }}
    >
      <div className="grid gap-1.5">
        <Label htmlFor={`${id}-pin`}>{t("new")}</Label>
        <Input
          id={`${id}-pin`}
          inputMode="numeric"
          type="password"
          autoComplete="off"
          pattern="\d{4,6}"
          maxLength={6}
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
          required
        />
      </div>
      <Button type="submit" disabled={pending}>{t("submit")}</Button>
    </form>
  );
}

export function AccountForms() {
  const t = useTranslations("Profile");
  return (
    <div className="grid max-w-3xl gap-6 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>{t("password.title")}</CardTitle>
          <CardDescription>{t("password.hint")}</CardDescription>
        </CardHeader>
        <CardContent><PasswordForm /></CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{t("pin.title")}</CardTitle>
          <CardDescription>{t("pin.hint")}</CardDescription>
        </CardHeader>
        <CardContent><PinForm /></CardContent>
      </Card>
    </div>
  );
}
