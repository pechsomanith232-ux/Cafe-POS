import { notFound } from "next/navigation";
import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { PageHeader } from "@/frontend/components/shared/page-header";
import { ForbiddenError } from "@/backend/permissions";
import { Badge } from "@/frontend/components/ui/badge";
import { getContext } from "@/backend/context";
import { NotFoundError } from "@/lib/errors";
import { fmtDateTime } from "@/lib/format";
import { getCount } from "@/backend/queries/inventory";
import { CountSheet } from "./count-sheet";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

export default async function CountPage({ params }: PageProps<"/[locale]/inventory/counts/[id]">) {
  const { id, locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const tr = await getTranslations("Inventory");
  const ctx = await getContext();
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const count = await getCount(ctx, id).catch((err) => {
    if (err instanceof NotFoundError) notFound();
    if (err instanceof ForbiddenError) return null;
    throw err;
  });
  if (!count) return <AccessDenied permission="inventory.count" />;
  const status = { draft: tr("inProgress"), posted: tr("posted"), cancelled: tr("cancelled") }[count.status] ?? count.status;
  return (
    <>
      <PageHeader
        title={tr("stockCount")}
        description={tr("startedAt", { date: fmtDateTime(count.createdAt) })}
        actions={<Badge variant={count.status === "draft" ? "outline" : "secondary"}>{status}</Badge>}
      />
      <CountSheet count={count} />
    </>
  );
}
