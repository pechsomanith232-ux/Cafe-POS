import { eq } from "drizzle-orm";
import { branches, user } from "@/backend/db/schema";
import { readBranchSettings } from "@/lib/branch-settings";
import { getContext } from "@/backend/context";
import { hasPermission } from "@/backend/permissions";
import { getStoreProfile } from "@/backend/services/store-profile";
import { visibleNav } from "@/lib/nav";
import { SidebarNav, type SidebarData } from "./sidebar-nav";

/** Server part: loads the context and passes only plain data to the client. */
export async function AppSidebar({ variant = "desktop" }: { variant?: "desktop" | "mobile" }) {
  const ctx = await getContext();
  const active = ctx.access.get(ctx.branchId)!;
  const [[branch], [me], store] = await Promise.all([
    ctx.db.select({ settings: branches.settings }).from(branches).where(eq(branches.id, ctx.branchId)),
    ctx.db.select({ email: user.email, createdAt: user.createdAt }).from(user).where(eq(user.id, ctx.userId)),
    getStoreProfile(ctx),
  ]);
  const data: SidebarData = {
    userName: ctx.userName,
    roleName: active.roleName,
    email: me?.email ?? "",
    memberSince: me?.createdAt.toISOString() ?? null,
    branchName: active.branchName,
    store,
    canEditStore: hasPermission(ctx, ctx.branchId, "settings.manage"),
    branchId: ctx.branchId,
    branches: [...ctx.access.values()].map((b) => ({ id: b.branchId, code: b.branchCode, name: b.branchName })),
    groups: visibleNav(ctx, { kitchenEnabled: readBranchSettings(branch?.settings).kitchenEnabled }),
  };
  return <SidebarNav data={data} variant={variant} />;
}
