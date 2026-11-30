"use client";

import { Globe, ImageIcon, Mail, MapPin, Phone, QrCode, Send, Store, Trash2, Upload } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { removeStoreImageAction, saveStoreProfile, uploadStoreImageAction } from "@/app/[locale]/(app)/actions";
import { Button } from "@/frontend/components/ui/button";
import { Input } from "@/frontend/components/ui/input";
import { Label } from "@/frontend/components/ui/label";
import { Textarea } from "@/frontend/components/ui/textarea";
import { useRouter } from "@/i18n/navigation";
import type { StoreImageKind, StoreProfileInput, StoreProfileView } from "@/lib/store-profile";

type Field = Exclude<keyof StoreProfileInput, "name" | "address">;

/** My profile → Store: the business's name, logo, contacts and payment QR (owner only). */
export function StoreProfileTab({ store }: { store: StoreProfileView }) {
  const t = useTranslations("Profile.store");
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const initial: Required<StoreProfileInput> = {
    name: store.name, phone: store.phone, email: store.email, address: store.address,
    website: store.website, facebook: store.facebook, telegram: store.telegram, paymentNote: store.paymentNote,
  };
  const [v, setV] = useState(initial);
  const dirty = (Object.keys(initial) as (keyof typeof initial)[]).some((k) => v[k] !== initial[k]);
  const set = (k: keyof typeof initial) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setV({ ...v, [k]: e.target.value });

  const field = (k: Field, Icon: typeof Phone, props: React.ComponentProps<"input"> = {}) => (
    <div className="grid gap-1.5">
      <Label htmlFor={`store-${k}`} className="flex items-center gap-1.5"><Icon className="size-4" /> {t(`fields.${k}`)}</Label>
      <Input id={`store-${k}`} value={v[k]} onChange={set(k)} {...props} />
    </div>
  );

  return (
    <form
      className="grid gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const r = await saveStoreProfile(v);
          if (r.ok) { toast.success(t("saved")); router.refresh(); }
          else toast.error(r.error);
        });
      }}
    >
      <div>
        <h3 className="font-semibold">{t("title")}</h3>
        <p className="text-sm text-muted-foreground">{t("hint")}</p>
      </div>

      <ImageField kind="logo" url={store.logoUrl} label={t("logo")} hint={t("logoHint")} icon={ImageIcon} />

      <div className="grid gap-1.5">
        <Label htmlFor="store-name" className="flex items-center gap-1.5"><Store className="size-4" /> {t("fields.name")}</Label>
        <Input id="store-name" value={v.name} onChange={set("name")} maxLength={100} required />
      </div>

      <section className="grid gap-3">
        <h4 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t("contact")}</h4>
        <div className="grid gap-3 sm:grid-cols-2">
          {field("phone", Phone, { type: "tel", maxLength: 40, autoComplete: "tel" })}
          {field("email", Mail, { type: "email", autoComplete: "email" })}
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="store-address" className="flex items-center gap-1.5"><MapPin className="size-4" /> {t("fields.address")}</Label>
          <Textarea id="store-address" rows={2} value={v.address} onChange={set("address")} maxLength={200} />
        </div>
        {field("website", Globe, { maxLength: 200, placeholder: "www.example.com" })}
      </section>

      <section className="grid gap-3">
        <h4 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t("social")}</h4>
        <div className="grid gap-3 sm:grid-cols-2">
          {field("facebook", Globe, { maxLength: 200, placeholder: "facebook.com/yourcafe" })}
          {field("telegram", Send, { maxLength: 100, placeholder: "@yourcafe" })}
        </div>
        <ImageField kind="paymentQr" url={store.paymentQrUrl} label={t("paymentQr")} hint={t("paymentQrHint")} icon={QrCode} />
        {field("paymentNote", QrCode, { maxLength: 120, placeholder: t("paymentNotePlaceholder") })}
      </section>

      <Button type="submit" disabled={pending || !dirty || !v.name.trim()}>{t("save")}</Button>
    </form>
  );
}

/** Upload / replace / remove one store image. Saves straight away, separate from the form. */
function ImageField({ kind, url, label, hint, icon: Icon }: { kind: StoreImageKind; url: string | null; label: string; hint: string; icon: typeof ImageIcon }) {
  const t = useTranslations("Profile.store");
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [pending, start] = useTransition();
  const upload = (file: File) =>
    start(async () => {
      const form = new FormData();
      form.set("image", file);
      const r = await uploadStoreImageAction(kind, form);
      if (!r.ok) return void toast.error(r.error);
      toast.success(t("imageSaved"));
      router.refresh();
    });
  const remove = () =>
    start(async () => {
      const r = await removeStoreImageAction(kind);
      if (!r.ok) return void toast.error(r.error);
      router.refresh();
    });
  return (
    <div className="flex items-center gap-4 rounded-lg border bg-muted/30 p-3">
      <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-card">
        {/* eslint-disable-next-line @next/next/no-img-element -- served by /api/uploads or the bucket */}
        {url ? <img src={url} alt={label} className="size-full object-contain" /> : <Icon className="size-7 text-muted-foreground" />}
      </div>
      <div className="grid min-w-0 gap-1.5">
        <div className="text-sm font-medium">{label}</div>
        <p className="text-xs text-muted-foreground">{hint}</p>
        <div className="flex flex-wrap gap-2">
          <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" aria-label={label}
            onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ""; }} />
          <Button type="button" variant="outline" size="sm" disabled={pending} onClick={() => input.current?.click()}><Upload /> {url ? t("replace") : t("upload")}</Button>
          {url && <Button type="button" variant="ghost" size="sm" disabled={pending} onClick={remove}><Trash2 /> {t("remove")}</Button>}
        </div>
      </div>
    </div>
  );
}
