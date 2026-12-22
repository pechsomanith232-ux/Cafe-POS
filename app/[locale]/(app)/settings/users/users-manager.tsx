"use client";

import { useTranslations } from "next-intl";

import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRound, Plus, Search } from "lucide-react";
import { useMemo, useState, useTransition } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import {
  assignRoleAction,
  createUserAction,
  removeRoleAction,
  resetPasswordAction,
  setUserActiveAction,
  setUserPinAction,
  testPinAction,
  updateUserNameAction,
} from "@/app/[locale]/(app)/settings/actions";
import { Field } from "@/frontend/components/shared/field";
import { ManagerPinDialog } from "@/frontend/components/shared/manager-pin-dialog";
import { Badge } from "@/frontend/components/ui/badge";
import { Button } from "@/frontend/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/frontend/components/ui/dialog";
import { Input } from "@/frontend/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/frontend/components/ui/select";
import { Separator } from "@/frontend/components/ui/separator";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/frontend/components/ui/sheet";
import { Switch } from "@/frontend/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/frontend/components/ui/table";
import type { UserRow } from "@/backend/queries/settings";
import { createUserInput } from "@/lib/validators/settings";

type Option = { id: string; name: string };
type BranchOption = { id: string; code: string; name: string };
const NO_ACCESS = "__none__";

export function UsersManager({
  users,
  roles,
  branches,
  activeBranchId,
  currentUserId,
}: {
  users: UserRow[];
  roles: Option[];
  branches: BranchOption[];
  activeBranchId: string;
  currentUserId: string;
}) {
  const t = useTranslations("Staff");
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [managingId, setManagingId] = useState<string | null>(null);
  const [testingPin, setTestingPin] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? users.filter((u) => u.name.toLowerCase().includes(q) || u.email.includes(q) || u.username.includes(q)) : users;
  }, [users, query]);
  const managing = users.find((u) => u.userId === managingId) ?? null;

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="relative w-full max-w-xs">
          <Search className="absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
          <Input className="pl-8" placeholder={t("search")} value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setTestingPin(true)}>
            <KeyRound /> {t("test")}
          </Button>
          <Button onClick={() => setCreating(true)}>
            <Plus /> {t("newUser")}
          </Button>
        </div>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("name")}</TableHead>
              <TableHead>{t("email")}</TableHead>
              <TableHead>{t("roles")}</TableHead>
              <TableHead>{t("pin")}</TableHead>
              <TableHead>{t("status")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((u) => (
              <TableRow key={u.userId} className="cursor-pointer" onClick={() => setManagingId(u.userId)}>
                <TableCell className="font-medium">
                  {u.name} {u.userId === currentUserId && <span className="text-muted-foreground">{t("you")}</span>}
                </TableCell>
                <TableCell>{u.email}<div className="text-xs text-muted-foreground">{t("username")} · {u.username}</div></TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    {u.assignments.length === 0 && <span className="text-sm text-muted-foreground">{t("noBranch")}</span>}
                    {u.assignments.map((a) => (
                      <Badge key={a.branchId} variant="secondary">{a.branchCode}: {a.roleName}</Badge>
                    ))}
                  </div>
                </TableCell>
                <TableCell>{u.hasPin ? t("set") : "—"}</TableCell>
                <TableCell>
                  <Badge variant={u.isActive ? "secondary" : "outline"}>{u.isActive ? t("active") : t("inactive")}</Badge>
                </TableCell>
              </TableRow>
            ))}
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">{t("empty")}</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {creating && (
        <CreateUserDialog roles={roles} branches={branches} defaultBranchId={activeBranchId} onClose={() => setCreating(false)} />
      )}
      <Sheet open={!!managing} onOpenChange={(open) => !open && setManagingId(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-md">
          {managing && (
            <ManageUser key={managing.userId} user={managing} roles={roles} branches={branches} isSelf={managing.userId === currentUserId} />
          )}
        </SheetContent>
      </Sheet>
      <ManagerPinDialog
        open={testingPin}
        onOpenChange={setTestingPin}
        permission="pos.discount.override"
        title={t("test")}
        description={t("testHint")}
        onConfirm={async (approval) => {
          const r = await testPinAction(approval, "pos.discount.override");
          if (r.ok) toast.success(t("approved"));
          return r;
        }}
      />
    </>
  );
}

type CreateIn = z.input<typeof createUserInput>;
type CreateOut = z.output<typeof createUserInput>;

function CreateUserDialog({
  roles,
  branches,
  defaultBranchId,
  onClose,
}: {
  roles: Option[];
  branches: BranchOption[];
  defaultBranchId: string;
  onClose: () => void;
}) {
  const t = useTranslations("Staff");
  const form = useForm<CreateIn, unknown, CreateOut>({
    resolver: zodResolver(createUserInput),
    defaultValues: { username: "", email: "", name: "", password: "", branchId: defaultBranchId, roleId: "", pin: undefined },
  });
  const e = form.formState.errors;

  async function onSubmit(values: CreateOut) {
    const r = await createUserAction(values);
    if (r.ok) {
      toast.success(t("created", { name: values.name }));
      onClose();
    } else if (r.error === "Username already taken.") form.setError("username", { type: "taken" });
    else toast.error(r.error);
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("newUser")}</DialogTitle>
        </DialogHeader>
        <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="grid gap-3">
          <Field label={t("fullName")} error={e.name && t("badName")}><Input {...form.register("name")} /></Field>
          <Field label={t("emailLabel")} error={e.email && t("badEmail")}><Input type="email" {...form.register("email")} /></Field>
          <Field label={t("username")} error={e.username && t(e.username.type === "taken" ? "taken" : "badUsername")}>
            <Input autoCapitalize="none" autoComplete="off" {...form.register("username")} />
            <span className="text-xs text-muted-foreground">{t("hint")}</span>
          </Field>
          <Field label={t("temporary")} error={e.password && t("badPassword")}>
            <Input type="text" autoComplete="off" {...form.register("password")} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("branch")} error={e.branchId && t("branch")}>
              <Controller
                control={form.control}
                name="branchId"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {branches.map((b) => <SelectItem key={b.id} value={b.id}>{b.code} · {b.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                )}
              />
            </Field>
            <Field label={t("role")} error={e.roleId ? t("pick") : undefined}>
              <Controller
                control={form.control}
                name="roleId"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger className="w-full"><SelectValue placeholder={t("choose")} /></SelectTrigger>
                    <SelectContent>
                      {roles.map((r) => <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                )}
              />
            </Field>
          </div>
          <Field label={t("optionalPin")} error={e.pin && t("digits")}>
            <Input
              inputMode="numeric"
              autoComplete="off"
              maxLength={6}
              {...form.register("pin", { setValueAs: (v: string) => (v ? v : undefined) })}
            />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>{t("cancel")}</Button>
            <Button type="submit" disabled={form.formState.isSubmitting}>{t("create")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ManageUser({
  user,
  roles,
  branches,
  isSelf,
}: {
  user: UserRow;
  roles: Option[];
  branches: BranchOption[];
  isSelf: boolean;
}) {
  const t = useTranslations("Staff");
  const [pending, startTransition] = useTransition();
  const [name, setName] = useState(user.name);
  const [password, setPassword] = useState("");
  const [pin, setPin] = useState("");

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, success: string, after?: () => void) =>
    startTransition(async () => {
      const r = await fn();
      if (r.ok) {
        toast.success(success);
        after?.();
      } else toast.error(r.error ?? t("failed"));
    });

  return (
    <div className="grid gap-5 p-4">
      <SheetHeader className="p-0">
        <SheetTitle>{user.name}</SheetTitle>
        <SheetDescription>{user.email} · {user.username}</SheetDescription>
      </SheetHeader>

      <div className="grid gap-2">
        <Field label={t("fullName")}>
          <div className="flex gap-2">
            <Input value={name} onChange={(e) => setName(e.target.value)} />
            <Button variant="outline" disabled={pending || name === user.name} onClick={() => run(() => updateUserNameAction(user.userId, name), t("saved"))}>
              {t("save")}
            </Button>
          </div>
        </Field>
      </div>

      <Separator />
      <div className="grid gap-3">
        <h3 className="text-sm font-medium">{t("branchRoles")}</h3>
        {branches.map((b) => {
          const current = user.assignments.find((a) => a.branchId === b.id);
          return (
            <div key={b.id} className="flex items-center justify-between gap-3">
              <span className="text-sm">{b.code} · {b.name}</span>
              <Select
                value={current?.roleId ?? NO_ACCESS}
                disabled={pending || isSelf}
                onValueChange={(roleId) =>
                  run(
                    () =>
                      roleId === NO_ACCESS
                        ? removeRoleAction({ userId: user.userId, branchId: b.id })
                        : assignRoleAction({ userId: user.userId, branchId: b.id, roleId }),
                    t("updated"),
                  )
                }
              >
                <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_ACCESS}>{t("none")}</SelectItem>
                  {roles.map((r) => <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          );
        })}
        {isSelf && <p className="text-xs text-muted-foreground">{t("self")}</p>}
      </div>

      <Separator />
      <Field label={t("resetLabel")}>
        <div className="flex gap-2">
          <Input type="text" autoComplete="off" placeholder={t("newPassword")} value={password} onChange={(e) => setPassword(e.target.value)} />
          <Button variant="outline" disabled={pending || password.length < 8} onClick={() => run(() => resetPasswordAction(user.userId, password), t("resetDone"), () => setPassword(""))}>
            {t("reset")}
          </Button>
        </div>
      </Field>
      <Field label={user.hasPin ? t("hasPin") : t("noPin")}>
        <div className="flex gap-2">
          <Input inputMode="numeric" type="password" autoComplete="off" maxLength={6} placeholder={t("digits")} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} />
          <Button variant="outline" disabled={pending || pin.length < 4} onClick={() => run(() => setUserPinAction(user.userId, pin), t("pinSaved"), () => setPin(""))}>
            {t("setPin")}
          </Button>
        </div>
      </Field>

      <Separator />
      <label className="flex items-center justify-between text-sm">
        <span>
          {t("enabled")}
          <span className="block text-xs text-muted-foreground">{t("disabledHint")}</span>
        </span>
        <Switch
          checked={user.isActive}
          disabled={pending || isSelf}
          onCheckedChange={(on) => run(() => setUserActiveAction(user.userId, on), on ? t("activated") : t("deactivated"))}
        />
      </label>
    </div>
  );
}
