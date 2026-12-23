import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { PageHeader } from "@/frontend/components/shared/page-header";
import { getContext } from "@/backend/context";
import { hasPermission } from "@/backend/permissions";
import { PERMISSION_KEYS, PERMISSIONS_WITH_LIMIT } from "@/lib/permissions-catalog";
import { listRoles } from "@/backend/queries/settings";
import { RolesManager } from "./roles-manager";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata({ params }: PageProps<"/[locale]/settings/roles">) {
  const t = await getTranslations({ locale: (await params).locale as Locale, namespace: "Settings" });
  return { title: t("roles") };
}

export default async function RolesPage({ params }: PageProps<"/[locale]/settings/roles">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const t = await getTranslations("Settings");
  const ctx = await getContext();
  if (!hasPermission(ctx, ctx.branchId, "roles.manage")) return <AccessDenied permission="roles.manage" />;
  const roles = await listRoles(ctx);
  const permissionsT = await getTranslations("PermissionDescriptions");
  const catalog = PERMISSION_KEYS.map((key) => ({
    key,
    description: permissionsT(key.replaceAll(".", "_") as keyof typeof import("@/messages/en.json").PermissionDescriptions),
    hasLimit: PERMISSIONS_WITH_LIMIT.includes(key),
  }));
  return (
    <>
      <PageHeader title={t("roles")} description={t("rolesHelp")} />
      <RolesManager roles={roles} catalog={catalog} />
    </>
  );
}
