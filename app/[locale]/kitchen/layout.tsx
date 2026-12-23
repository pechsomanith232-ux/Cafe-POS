import { Suspense } from "react";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale: locale as Locale, namespace: "Metadata" });
  return { title: t("kitchen") };
}

export default async function KitchenLayout({ params, children }: LayoutProps<"/[locale]/kitchen">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const t = await getTranslations("Common");
  return <Suspense fallback={<div className="p-6 text-sm text-muted-foreground">{t("loading")}</div>}>{children}</Suspense>;
}
