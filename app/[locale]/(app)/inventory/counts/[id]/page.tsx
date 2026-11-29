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
import { setRequestLocale } from "next-intl/server";

export default async function CountPage({ params }: PageProps<"/[locale]/inventory/counts/[id]">) {
  const { id, locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const ctx = await getContext();
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const count = await getCount(ctx, id).catch((err) => {
    if (err instanceof NotFoundError) notFound();
    if (err instanceof ForbiddenError) return null;
    throw err;
  });
  if (!count) return <AccessDenied permission="inventory.count" />;
  const status = { draft: "In progress", posted: "Posted", cancelled: "Cancelled" }[count.status] ?? count.status;
  return (
    <>
      <PageHeader
        title="Stock count"
        description={`Started ${fmtDateTime(count.createdAt)}. Posting sets stock to the counted amounts.`}
        actions={<Badge variant={count.status === "draft" ? "outline" : "secondary"}>{status}</Badge>}
      />
      <CountSheet count={count} />
    </>
  );
}
