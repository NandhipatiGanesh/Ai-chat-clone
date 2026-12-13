"use client";

import React, { useRef, useState } from "react";
import { RESOURCE_LINKS, type SettingsTabId } from "@/data/settings";
import {
  CloseIcon,
  HelpCircleIcon,
  MoonIcon,
  SlidersIcon,
  SunIcon,
  SystemMonitorIcon,
  UserCircleIcon,
  UsersIcon,
} from "@/components/icons/Icons";
import {
  ProfileAvatar,
  useProfile,
} from "@/components/providers/ProfileProvider";
import { api, errorMessage } from "@/lib/api";
import { prepareImage } from "@/lib/images";
import { type ThemeMode, useTheme } from "@/components/providers/ThemeProvider";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import {
  ModalBody,
  ModalContent,
  ModalOverlayBackdrop,
} from "@/components/ui/Modal";
import { Toggle } from "@/components/ui/Toggle";
import { BRAND_NAME, FallenMark } from "@/components/brand/FallenLogo";
import { UsersTab } from "./UsersTab";
import { MemoryTab } from "./MemoryTab";
import { cn } from "@/lib/utils";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: SettingsTabId;
  onLogout?: () => void;
  onNotify?: (message: string) => void;
}

function AccountTab({
  onClose,
  onLogout,
  onNotify,
}: {
  onClose: () => void;
  onLogout?: () => void;
  onNotify?: (message: string) => void;
}) {
  const { profile, setProfile } = useProfile();
  const [editing, setEditing] = useState<"name" | "email" | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const startEdit = (field: "name" | "email") => {
    setDraft((field === "name" ? profile?.name : profile?.email) ?? "");
    setEditing(field);
  };

  const save = async () => {
    if (!editing || busy) return;
    setBusy(true);
    try {
      const value = draft.trim();
      setProfile(
        await api.updateProfile(
          editing === "name" ? { name: value } : { email: value },
        ),
      );
      setEditing(null);
    } catch (err) {
      onNotify?.(errorMessage(err).replace(/^API error \d+: /, ""));
    } finally {
      setBusy(false);
    }
  };

  const changePhoto = async (file: File) => {
    setBusy(true);
    try {
      const { dataUrl } = await prepareImage(file, 256);
      setProfile(await api.setAvatar(dataUrl));
    } catch (err) {
      onNotify?.(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const removePhoto = async () => {
    try {
      setProfile(await api.setAvatar(null));
    } catch (err) {
      onNotify?.(errorMessage(err));
    }
  };

  const field = (
    key: "name" | "email",
    label: string,
    value: string,
    placeholder: string,
  ) =>
    editing === key ? (
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <Input
          label={label}
          type={key === "email" ? "email" : "text"}
          className="h-11"
          value={draft}
          autoFocus
          maxLength={key === "name" ? 80 : 200}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={placeholder}
        />
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            appearance="outline"
            className="text-sm h-8 px-3"
            onClick={() => setEditing(null)}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            className="text-sm h-8 px-3 bg-gray-800 hover:bg-gray-900"
            disabled={busy || (key === "name" && !draft.trim())}
          >
            Save
          </Button>
        </div>
      </form>
    ) : (
      <div className="flex flex-col sm:flex-row gap-4 sm:items-center justify-between py-2">
        <div>
          <p className="text-xs text-text-100 mb-1">{label}</p>
          <p
            className={cn(
              "text-sm font-medium",
              value ? "text-title-50" : "text-text-200",
            )}
          >
            {value || placeholder}
          </p>
        </div>
        <Button
          appearance="outline"
          className="text-sm h-8 px-3"
          onClick={() => startEdit(key)}
        >
          {value ? "Edit" : "Add"}
        </Button>
      </div>
    );

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="py-3 border-b flex justify-between items-center border-base-100 bg-background-50 z-10">
        <h3 className="text-xl font-medium text-title-50">Account</h3>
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

      <div className="flex-1 overflow-y-auto pt-6 space-y-6 max-h-[550px] no-scrollbar pr-1">
        <div className="flex flex-col sm:flex-row gap-4 sm:items-center justify-between">
          <div className="flex flex-col sm:flex-row gap-4 sm:items-center">
            <ProfileAvatar className="size-12 text-base" />
            <div>
              <h4 className="font-medium text-title-50 text-base">
                {profile?.name ?? "…"}
              </h4>
              {profile?.email && (
                <p className="text-sm text-text-100">{profile.email}</p>
              )}
            </div>
          </div>
          <div className="flex gap-2">
            <input
              type="file"
              ref={fileInputRef}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void changePhoto(file);
                e.target.value = "";
              }}
              className="hidden"
              accept="image/png,image/jpeg,image/webp"
            />
            {profile?.avatar_url && (
              <Button
                appearance="outline"
                className="text-sm h-8 px-3"
                onClick={() => void removePhoto()}
              >
                Remove
              </Button>
            )}
            <Button
              appearance="outline"
              className="text-sm h-8 px-3"
              disabled={busy}
              onClick={() => fileInputRef.current?.click()}
            >
              {profile?.avatar_url ? "Change photo" : "Add photo"}
            </Button>
          </div>
        </div>

        {field("name", "Name", profile?.name ?? "", "Your name")}
        {field(
          "email",
          "Email (you sign in with this)",
          profile?.email ?? "",
          "",
        )}

        <PasswordSection onNotify={onNotify} />

        {
          <>
            <div className="border-t border-base-100 my-4" />
            <div className="flex flex-col sm:flex-row gap-4 sm:items-center justify-between py-2">
              <div>
                <p className="text-sm font-medium text-title-50">Sign out</p>
                <p className="text-xs text-text-100">
                  Sign out of {BRAND_NAME} on this device
                </p>
              </div>
              <Button
                appearance="outline"
                className="text-sm h-8 px-3"
                onClick={() => {
                  onClose();
                  onLogout?.();
                }}
              >
                Sign out
              </Button>
            </div>
          </>
        }
      </div>
    </div>
  );
}

function PreferenceTab({
  theme,
  setTheme,
  onClose,
}: {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  onClose: () => void;
}) {
  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="py-3 border-b border-base-100 flex justify-between items-center bg-background-50 z-10">
        <h3 className="text-xl font-medium text-title-50">Preference</h3>
        <Button
          variant="ghost"
          iconOnly
          size="xs"
          className="text-text-100 hover:text-title-50"
          onClick={onClose}
          aria-label="Close preference"
        >
          <CloseIcon className="size-6" />
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto pt-6 pb-10 space-y-8 pr-1">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="text-sm font-medium text-title-50">Theme</h4>
            <p className="text-xs text-text-100">
              Adjust your display appearance
            </p>
          </div>
          <div className="flex items-center rounded-full border border-base-100 h-8 p-0.5">
            <button
              type="button"
              aria-label="System theme"
              onClick={() => setTheme("system")}
              className={cn(
                "cursor-pointer rounded-full text-title-50 inline-flex items-center justify-center p-1.5 h-7 w-7 transition-all",
                theme === "system"
                  ? "bg-background-soft-100 shadow-xs"
                  : "hover:bg-background-soft-100 hover:shadow-xs",
              )}
            >
              <SystemMonitorIcon />
            </button>
            <button
              type="button"
              aria-label="Light theme"
              onClick={() => setTheme("light")}
              className={cn(
                "cursor-pointer rounded-full text-title-50 inline-flex items-center justify-center p-1.5 h-7 w-7 transition-all",
                theme === "light"
                  ? "bg-background-soft-100 shadow-xs"
                  : "hover:bg-background-soft-100 hover:shadow-xs",
              )}
            >
              <SunIcon />
            </button>
            <button
              type="button"
              aria-label="Dark theme"
              onClick={() => setTheme("dark")}
              className={cn(
                "cursor-pointer rounded-full text-title-50 p-1.5 h-7 w-7 inline-flex items-center justify-center transition-all",
                theme === "dark"
                  ? "bg-background-soft-100 shadow-xs"
                  : "hover:bg-background-soft-100 hover:shadow-xs",
              )}
            >
              <MoonIcon />
            </button>
          </div>
        </div>

        <div className="border-t border-base-100 my-4" />

        <div className="flex items-center justify-between">
          <div>
            <h4 className="text-sm font-medium text-title-50">Deep Research</h4>
            <p className="text-xs text-text-100">
              Get notified Your detailed research findings are ready
            </p>
          </div>
          <Toggle size="sm" defaultChecked />
        </div>

        <div className="flex items-center justify-between">
          <div>
            <h4 className="text-sm font-medium text-title-50">Newsletter</h4>
            <p className="text-xs text-text-100">
              Stay updated with the latest news and insights
            </p>
          </div>
          <Toggle size="sm" />
        </div>
      </div>
    </div>
  );
}

function ResourcesTab({
  onClose,
  onNotify,
}: {
  onClose: () => void;
  onNotify?: (message: string) => void;
}) {
  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="py-3 border-b flex justify-between items-center border-base-100 bg-background-50 z-10">
        <h3 className="text-xl font-medium text-title-50">Resources</h3>
        <Button
          variant="ghost"
          iconOnly
          size="xs"
          className="text-text-100 hover:text-title-50"
          onClick={onClose}
          aria-label="Close resources"
        >
          <CloseIcon className="size-6" />
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto pt-6 pr-1">
        <ul className="space-y-4">
          {RESOURCE_LINKS.map((item, index) => (
            <li
              key={index}
              className="flex flex-col sm:flex-row gap-4 sm:items-center justify-between py-2 border-b border-base-50/50 last:border-0"
            >
              <div>
                <p className="font-medium text-title-50 text-sm">
                  {item.title}
                </p>
                <p className="text-xs text-text-100">{item.description}</p>
              </div>
              <div>
                <Button
                  appearance="outline"
                  size="xs"
                  className="h-8 text-sm px-3"
                  onClick={() => onNotify?.(`Opening ${item.title}...`)}
                >
                  {item.buttonText}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** Change your password (signs you out on your other devices). */
function PasswordSection({
  onNotify,
}: {
  onNotify?: (message: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const reset = () => {
    setOpen(false);
    setCurrent("");
    setNext("");
    setConfirm("");
    setError("");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (next !== confirm) return setError("The new passwords don't match");
    setBusy(true);
    setError("");
    try {
      await api.changePassword(current, next);
      reset();
      onNotify?.("Password changed. Your other devices were signed out.");
    } catch (err) {
      setError(errorMessage(err).replace(/^API error \d+: /, ""));
    } finally {
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <div className="flex flex-col sm:flex-row gap-4 sm:items-center justify-between py-2">
        <div>
          <p className="text-xs text-text-100 mb-1">Password</p>
          <p className="text-sm font-medium text-title-50 tracking-tighter">
            ••••••••••
          </p>
        </div>
        <Button
          appearance="outline"
          className="text-sm h-8 px-3"
          onClick={() => setOpen(true)}
        >
          Change
        </Button>
      </div>
    );
  }
  return (
    <form className="space-y-3 pt-2" onSubmit={submit}>
      <Input
        label="Current password"
        type="password"
        autoComplete="current-password"
        className="h-11"
        value={current}
        onChange={(e) => setCurrent(e.target.value)}
        autoFocus
      />
      <Input
        label="New password"
        type="password"
        autoComplete="new-password"
        className="h-11"
        value={next}
        onChange={(e) => setNext(e.target.value)}
      />
      <Input
        label="Confirm new password"
        type="password"
        autoComplete="new-password"
        className="h-11"
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        state={error ? "error" : "default"}
        hint={error || "At least 8 characters."}
      />
      <div className="flex justify-end gap-2">
        <Button
          type="button"
          appearance="outline"
          className="text-sm h-8 px-3"
          onClick={reset}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          className="text-sm h-8 px-3 bg-gray-800 hover:bg-gray-900"
          disabled={busy || !current || next.length < 8 || !confirm}
        >
          Change password
        </Button>
      </div>
    </form>
  );
}

function SettingsModalBody({
  onClose,
  initialTab = "account",
  onLogout,
  onNotify,
}: Omit<SettingsModalProps, "isOpen">) {
  const [activeTab, setActiveTab] = useState<SettingsTabId>(initialTab);
  const { theme, setTheme } = useTheme();
  const { profile } = useProfile();

  const tabs: { id: SettingsTabId; label: string; icon: React.ReactNode }[] = [
    {
      id: "account",
      label: "Account",
      icon: <UserCircleIcon className="size-5" />,
    },
    {
      id: "preference",
      label: "Preference",
      icon: <SlidersIcon className="size-5" />,
    },
    {
      id: "memory",
      label: "Memory",
      icon: <FallenMark size={18} />,
    },
    ...(profile?.is_admin
      ? [
          {
            id: "users" as const,
            label: "Users",
            icon: <UsersIcon className="size-5" />,
          },
        ]
      : []),
    {
      id: "resources",
      label: "Resources",
      icon: <HelpCircleIcon className="size-5" />,
    },
  ];

  const renderTabContent = () => {
    switch (activeTab) {
      case "account":
        return (
          <AccountTab
            onClose={onClose}
            onLogout={onLogout}
            onNotify={onNotify}
          />
        );
      case "preference":
        return (
          <PreferenceTab theme={theme} setTheme={setTheme} onClose={onClose} />
        );
      case "memory":
        return <MemoryTab onClose={onClose} onNotify={onNotify} />;
      case "users":
        return <UsersTab onClose={onClose} onNotify={onNotify} />;
      case "resources":
        return <ResourcesTab onClose={onClose} onNotify={onNotify} />;
    }
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-[180px_1fr] sm:h-[min(640px,calc(100vh-32px))] min-w-0 h-[90vh] max-h-screen">
      <div className="border-r border-base-50 rounded-l-2xl bg-background-50 px-2 py-6 flex flex-col overflow-hidden">
        <nav className="space-y-1 flex-1">
          {tabs.map((tab) => (
            <button
              type="button"
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2 rounded-2xl text-sm font-medium transition-all cursor-pointer",
                activeTab === tab.id
                  ? "bg-background-soft-100 text-title-50 shadow-sm"
                  : "text-text-100 hover:bg-background-soft-100 hover:text-text-50",
              )}
            >
              <span
                className={cn(
                  "size-5",
                  activeTab === tab.id ? "text-text-50" : "text-text-100",
                )}
              >
                {tab.icon}
              </span>
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      <div className="min-w-0 flex flex-col bg-background-soft-100 p-2 rounded-r-2xl overflow-y-auto max-h-[80vh] sm:max-h-none">
        <ModalBody className="flex-1 flex flex-col px-5 lg:px-8 bg-background-50 rounded-2xl pt-0">
          <div className="mx-2 flex-1 flex flex-col">{renderTabContent()}</div>
        </ModalBody>
      </div>
    </div>
  );
}

export function SettingsModal({
  isOpen,
  onClose,
  initialTab = "account",
  onLogout,
  onNotify,
}: SettingsModalProps) {
  return (
    <ModalOverlayBackdrop
      isOpen={isOpen}
      onOpenChange={(open) => !open && onClose()}
      isDismissable
    >
      <ModalContent
        showCloseButton={false}
        modalClassName="max-w-184"
        className="p-0 border-none w-full max-w-184 mx-auto rounded-2xl overflow-hidden overflow-y-auto shadow-xl"
      >
        {isOpen && (
          <SettingsModalBody
            key={initialTab}
            onClose={onClose}
            initialTab={initialTab}
            onLogout={onLogout}
            onNotify={onNotify}
          />
        )}
      </ModalContent>
    </ModalOverlayBackdrop>
  );
}
