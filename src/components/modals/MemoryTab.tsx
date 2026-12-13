"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CloseIcon, TrashIcon } from "@/components/icons/Icons";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { api, errorMessage, type ApiMemory } from "@/lib/api";

/** Settings tab: see, add and delete what Fallen remembers about the user. */
export function MemoryTab({
  onClose,
  onNotify,
}: {
  onClose: () => void;
  onNotify?: (message: string) => void;
}) {
  const [memories, setMemories] = useState<ApiMemory[] | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const load = useCallback(async () => {
    try {
      setMemories(await api.listMemories());
    } catch (err) {
      setMemories([]);
      onNotify?.(errorMessage(err));
    }
  }, [onNotify]);

  useEffect(() => {
    // Loads once when the tab opens; state is set after the request returns.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const add = async () => {
    const text = draft.trim();
    if (!text || busy) return;
    setBusy(true);
    try {
      const memory = await api.addMemory(text);
      setMemories((prev) => [...(prev ?? []), memory]);
      setDraft("");
    } catch (err) {
      onNotify?.(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    try {
      await api.deleteMemory(id);
      setMemories((prev) => (prev ?? []).filter((m) => m.id !== id));
    } catch (err) {
      onNotify?.(errorMessage(err));
    }
  };

  const clearAll = async () => {
    try {
      await api.clearMemories();
      setMemories([]);
      setConfirmClear(false);
      onNotify?.("Fallen forgot everything.");
    } catch (err) {
      onNotify?.(errorMessage(err));
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="py-3 border-b flex justify-between items-center border-base-100 bg-background-50 z-10">
        <h3 className="text-xl font-medium text-title-50">Memory</h3>
        <Button
          variant="ghost"
          iconOnly
          size="xs"
          className="text-text-100 hover:text-title-50"
          onClick={onClose}
          aria-label="Close memory"
        >
          <CloseIcon className="size-6" />
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto pt-5 pr-1 space-y-5">
        <p className="text-sm text-text-100">
          Fallen saves short facts you share about yourself (like your name, work or
          preferences) and uses them in every chat. You can remove anything here.
        </p>

        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void add();
          }}
        >
          <Input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder='Add a memory, e.g. "I prefer short answers"'
            maxLength={200}
            className="flex-1"
            aria-label="New memory"
          />
          <Button type="submit" size="xs" className="h-10 px-4 text-sm" disabled={!draft.trim() || busy}>
            Add
          </Button>
        </form>

        {memories === null ? (
          <p className="text-sm text-text-200">Loading…</p>
        ) : memories.length === 0 ? (
          <p className="text-sm text-text-200 py-6 text-center">
            Nothing remembered yet. Tell Fallen about yourself in a chat.
          </p>
        ) : (
          <ul className="divide-y divide-base-50 rounded-2xl border border-base-100">
            {memories.map((m) => (
              <li key={m.id} className="flex items-start gap-3 px-4 py-3">
                <p className="flex-1 text-sm text-title-50">{m.content}</p>
                <button
                  type="button"
                  onClick={() => void remove(m.id)}
                  className="text-text-100 hover:text-error-500 shrink-0 cursor-pointer rounded-full p-1"
                  aria-label={`Forget: ${m.content}`}
                  title="Forget this"
                >
                  <TrashIcon className="size-4.5" />
                </button>
              </li>
            ))}
          </ul>
        )}

        {!!memories?.length && (
          <div className="flex items-center justify-between gap-3 pb-4">
            <span className="text-xs text-text-100">{memories.length} saved</span>
            {confirmClear ? (
              <div className="flex items-center gap-2">
                <span className="text-sm text-text-200">Forget everything?</span>
                <Button appearance="outline" size="xs" className="h-8 px-3 text-sm" onClick={() => setConfirmClear(false)}>
                  Cancel
                </Button>
                <Button variant="danger" size="xs" className="h-8 px-3 text-sm" onClick={() => void clearAll()}>
                  Forget all
                </Button>
              </div>
            ) : (
              <Button appearance="outline" size="xs" className="h-8 px-3 text-sm" onClick={() => setConfirmClear(true)}>
                Clear all
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
