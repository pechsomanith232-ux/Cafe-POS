import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { PageHeader } from "@/frontend/components/shared/page-header";
import { getContext } from "@/backend/context";
import { hasPermission } from "@/backend/permissions";
import { listRoles, listUsers } from "@/backend/queries/settings";
import { UsersManager } from "./users-manager";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata({ params }: PageProps<"/[locale]/settings/users">) {
  const t = await getTranslations({ locale: (await params).locale as Locale, namespace: "Staff" });
  return { title: t("title") };
}

export default async function UsersPage({ params }: PageProps<"/[locale]/settings/users">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const t = await getTranslations("Staff");
  const ctx = await getContext();
  if (!hasPermission(ctx, ctx.branchId, "users.manage")) return <AccessDenied permission="users.manage" />;
  const [users, roles] = await Promise.all([listUsers(ctx), listRoles(ctx)]);
  const branches = [...ctx.access.values()]
    .filter((b) => b.permissions.has("users.manage"))
    .map((b) => ({ id: b.branchId, code: b.branchCode, name: b.branchName }));
  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />
      <UsersManager
        users={users}
        roles={roles.map((r) => ({ id: r.id, name: r.name }))}
        branches={branches}
        activeBranchId={ctx.branchId}
        currentUserId={ctx.userId}
      />
    </>
  );
}
