"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CloseIcon, TrashIcon } from "@/components/icons/Icons";
import { Button } from "@/components/ui/Button";
import { api, errorMessage, type ApiUserSummary } from "@/lib/api";

const date = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

/** Settings tab for the admin: everyone with an account; remove a person. */
export function UsersTab({
  onClose,
  onNotify,
}: {
  onClose: () => void;
  onNotify?: (message: string) => void;
}) {
  const [users, setUsers] = useState<ApiUserSummary[] | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setUsers(await api.listUsers());
    } catch (err) {
      setUsers([]);
      onNotify?.(errorMessage(err));
    }
  }, [onNotify]);

  useEffect(() => {
    // Loads once when the tab opens; state is set after the request returns.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const remove = async (id: string) => {
    setBusy(true);
    try {
      await api.deleteUser(id);
      setUsers((prev) => (prev ?? []).filter((u) => u.id !== id));
      setConfirmId(null);
    } catch (err) {
      onNotify?.(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="py-3 border-b flex justify-between items-center border-base-100 bg-background-50 z-10">
        <h3 className="text-xl font-medium text-title-50">Users</h3>
        <Button
          variant="ghost"
          iconOnly
          size="xs"
          className="text-title-50"
          onClick={onClose}
          aria-label="Close settings"
        >
          <CloseIcon className="size-6" />
        </Button>
      </div>

      <p className="pt-4 text-xs text-text-100">
        Everyone who has an account. Each person only sees their own chats and memory.
      </p>

      <div className="flex-1 overflow-y-auto pt-4 pb-6 space-y-2 no-scrollbar pr-1">
        {users === null && <p className="text-sm text-text-100">Loading…</p>}
        {users?.map((u) => (
          <div key={u.id} className="rounded-2xl border border-base-100 px-4 py-3">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-title-50 truncate">
                  {u.name}
                  {u.is_admin && (
                    <span className="ml-2 rounded-full bg-primary-500/10 px-2 py-0.5 text-[11px] font-medium text-primary-500">
                      Admin
                    </span>
                  )}
                </p>
                <p className="text-xs text-text-100 truncate">{u.email}</p>
                <p className="text-xs text-text-200 mt-1">
                  Joined {date(u.created_at)} · {u.chats} {u.chats === 1 ? "chat" : "chats"}
                  {u.last_active ? ` · last active ${date(u.last_active)}` : ""}
                </p>
              </div>
              {!u.is_admin && confirmId !== u.id && (
                <Button
                  variant="ghost"
                  iconOnly
                  size="xs"
                  className="text-text-100 hover:text-red-600 shrink-0"
                  aria-label={`Remove ${u.name}`}
                  onClick={() => setConfirmId(u.id)}
                >
                  <TrashIcon className="size-4" />
                </Button>
              )}
            </div>
            {confirmId === u.id && (
              <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-red-600">
                  Remove {u.name} and delete all their chats, memory and images? This can&apos;t be
                  undone.
                </p>
                <div className="flex gap-2 shrink-0">
                  <Button
                    appearance="outline"
                    className="text-sm h-8 px-3"
                    onClick={() => setConfirmId(null)}
                  >
                    Cancel
                  </Button>
                  <Button
                    appearance="outline"
                    variant="danger"
                    className="text-sm h-8 px-3"
                    disabled={busy}
                    onClick={() => void remove(u.id)}
                  >
                    Remove
                  </Button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
