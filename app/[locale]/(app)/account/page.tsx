import { PageHeader } from "@/frontend/components/shared/page-header";
import { getContext } from "@/backend/context";
import { AccountForms } from "@/frontend/components/account/account-forms";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata({ params }: PageProps<"/[locale]/account">) {
  const t = await getTranslations({ locale: (await params).locale as Locale, namespace: "Settings" });
  return { title: t("account") };
}

export default async function AccountPage({ params }: PageProps<"/[locale]/account">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const t = await getTranslations("Settings");
  const ctx = await getContext();
  return (
    <>
      <PageHeader title={t("account")} description={ctx.userName} />
      <AccountForms />
    </>
  );
}
