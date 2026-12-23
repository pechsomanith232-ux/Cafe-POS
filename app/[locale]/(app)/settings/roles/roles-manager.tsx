"use client";

import { useTranslations } from "next-intl";

import { Check, Lock, Pencil, Plus, Trash2 } from "lucide-react";
import { Fragment, useState, useTransition } from "react";
import { toast } from "sonner";
import { createRoleAction, deleteRoleAction, updateRoleAction } from "@/app/[locale]/(app)/settings/actions";
import { Field } from "@/frontend/components/shared/field";
import { Button } from "@/frontend/components/ui/button";
import { Checkbox } from "@/frontend/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/frontend/components/ui/dialog";
import { Input } from "@/frontend/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/frontend/components/ui/table";
import type { RoleRow } from "@/backend/queries/settings";

type CatalogEntry = { key: string; description: string; hasLimit: boolean };

const GROUP_LABELS = {
  "pos": "pos",
  "shift": "shifts",
  "inventory": "inventory",
  "menu": "menu",
  "purchasing": "purchasing",
  "customers": "customers",
  "ar": "customers",
  "reports": "reports",
  "settings": "settings",
  "users": "settings",
  "roles": "settings",
  "audit": "settings"
} as const;
type PermissionGroup = (typeof GROUP_LABELS)[keyof typeof GROUP_LABELS] | "other";

function grouped(catalog: CatalogEntry[]) {
  const groups = new Map<PermissionGroup, CatalogEntry[]>();
  for (const p of catalog) {
    const g = GROUP_LABELS[p.key.split(".")[0] as keyof typeof GROUP_LABELS] ?? "other";
    groups.set(g, [...(groups.get(g) ?? []), p]);
  }
  return [...groups];
}

const isLocked = (r: RoleRow) => r.isSystem && r.name === "Owner";

export function RolesManager({ roles, catalog }: { roles: RoleRow[]; catalog: CatalogEntry[] }) {
  const t = useTranslations("Settings");
  const [editing, setEditing] = useState<RoleRow | "new" | null>(null);
  const [pending, startTransition] = useTransition();
  const groups: [string, CatalogEntry[]][] = grouped(catalog).map(([group, entries]) => [group === "pos" ? "POS" : t(group), entries]);

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => setEditing("new")}><Plus /> {t("newRole")}</Button>
      </div>
      <div className="overflow-x-auto rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="sticky left-0 min-w-64 bg-background">{t("permission")}</TableHead>
              {roles.map((r) => (
                <TableHead key={r.id} className="min-w-28 text-center">
                  <div className="flex flex-col items-center gap-1 py-1">
                    <span className="font-medium text-foreground">{r.name}</span>
                    <span className="text-xs">{t("userCount", { count: r.userCount })}</span>
                    {isLocked(r) ? (
                      <Lock className="size-4" aria-label={t("locked")} />
                    ) : (
                      <div className="flex">
                        <Button variant="ghost" size="icon" className="size-7" aria-label={t("edit", { name: r.name })} onClick={() => setEditing(r)}>
                          <Pencil className="size-3.5" />
                        </Button>
                        {!r.isSystem && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-7"
                            aria-label={t("deleteRole", { name: r.name })}
                            disabled={pending}
                            onClick={() =>
                              confirm(t("confirmDeleteRole", { name: r.name })) &&
                              startTransition(async () => {
                                const res = await deleteRoleAction(r.id);
                                if (res.ok) toast.success(t("roleDeleted"));
                                else toast.error(res.error);
                              })
                            }
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {groups.map(([group, perms]) => (
              <Fragment key={group}>
                <TableRow className="bg-muted/50 hover:bg-muted/50">
                  <TableCell colSpan={roles.length + 1} className="sticky left-0 text-xs font-semibold uppercase">{group}</TableCell>
                </TableRow>
                {perms.map((p) => (
                  <TableRow key={p.key}>
                    <TableCell className="sticky left-0 bg-background">
                      <div className="text-sm">{p.description}</div>
                      <div className="font-mono text-xs text-muted-foreground">{p.key}</div>
                    </TableCell>
                    {roles.map((r) => {
                      const has = p.key in r.permissions;
                      const limit = r.permissions[p.key];
                      return (
                        <TableCell key={r.id} className="text-center">
                          {has ? (
                            limit != null ? <span className="text-sm">≤ {Number(limit)}%</span> : <Check className="mx-auto size-4" aria-label={t("allowed")} />
                          ) : (
                            <span className="text-muted-foreground">·</span>
                          )}
                        </TableCell>
                      );
                    })}
                  </TableRow>
                ))}
              </Fragment>
            ))}
          </TableBody>
        </Table>
      </div>
      {editing && (
        <RoleDialog role={editing === "new" ? null : editing} groups={groups} onClose={() => setEditing(null)} />
      )}
    </>
  );
}

function RoleDialog({
  role,
  groups,
  onClose,
}: {
  role: RoleRow | null;
  groups: [string, CatalogEntry[]][];
  onClose: () => void;
}) {
  const t = useTranslations("Settings");
  const common = useTranslations("Common");
  const [name, setName] = useState(role?.name ?? "");
  const [selected, setSelected] = useState<Record<string, string | null>>(role ? { ...role.permissions } : {});
  const [saving, setSaving] = useState(false);

  const toggle = (key: string, on: boolean) =>
    setSelected((s) => {
      const next = { ...s };
      if (on) next[key] = null;
      else delete next[key];
      return next;
    });

  async function save() {
    setSaving(true);
    const input = {
      name,
      permissions: Object.entries(selected).map(([key, limit]) => ({ key, limit: limit === "" ? null : limit })),
    };
    const r = role ? await updateRoleAction(role.id, input) : await createRoleAction(input);
    setSaving(false);
    if (r.ok) {
      toast.success(t("roleSaved"));
      onClose();
    } else toast.error(r.error);
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{role ? t("edit", { name: role.name }) : t("newRole")}</DialogTitle>
        </DialogHeader>
        <Field label={t("roleName")}>
          <Input value={name} onChange={(e) => setName(e.target.value)} disabled={role?.isSystem} />
        </Field>
        <div className="grid gap-4">
          {groups.map(([group, perms]) => (
            <div key={group}>
              <div className="mb-1 text-xs font-semibold uppercase text-muted-foreground">{group}</div>
              <div className="grid gap-2">
                {perms.map((p) => (
                  <div key={p.key} className="flex items-center gap-2 text-sm">
                    <Checkbox id={`perm-${p.key}`} checked={p.key in selected} onCheckedChange={(v) => toggle(p.key, v === true)} />
                    <label htmlFor={`perm-${p.key}`} className="flex-1">{p.description}</label>
                    {p.hasLimit && p.key in selected && (
                      <Input
                        aria-label={t("limit")}
                        className="h-8 w-20"
                        inputMode="decimal"
                        placeholder={t("maxPercent")}
                        value={selected[p.key] == null ? "" : String(Number(selected[p.key]))}
                        onChange={(e) => setSelected((s) => ({ ...s, [p.key]: e.target.value || null }))}
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>{common("cancel")}</Button>
          <Button onClick={save} disabled={saving || !name.trim()}>{t("saveRole")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
