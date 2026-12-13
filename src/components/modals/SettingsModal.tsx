"use client";

import React, { useRef, useState } from "react";
import {
  DEFAULT_USER_PROFILE,
  FREE_PLAN_FEATURES,
  LANGUAGE_OPTIONS,
  RESOURCE_LINKS,
  type SettingsTabId,
} from "@/data/settings";
import {
  CloseIcon,
  HelpCircleIcon,
  MoonIcon,
  SlidersIcon,
  SunIcon,
  SystemMonitorIcon,
  UserCircleIcon,
  WalletIcon,
} from "@/components/icons/Icons";
import { type ThemeMode, useTheme } from "@/components/providers/ThemeProvider";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import {
  ModalBody,
  ModalContent,
  ModalOverlayBackdrop,
} from "@/components/ui/Modal";
import { Toggle } from "@/components/ui/Toggle";
import { FallenMark } from "@/components/brand/FallenLogo";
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
  const [isEditingName, setIsEditingName] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [displayName, setDisplayName] = useState(DEFAULT_USER_PROFILE.name);
  const [draftName, setDraftName] = useState(DEFAULT_USER_PROFILE.name);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
            <img
              src={DEFAULT_USER_PROFILE.avatarUrl}
              className="size-12 rounded-full object-cover"
              alt="Avatar"
            />
            <div>
              <h4 className="font-medium text-title-50 text-base">
                {displayName}
              </h4>
              <p className="text-sm text-text-100">
                {DEFAULT_USER_PROFILE.accountEmail}
              </p>
            </div>
          </div>
          <div>
            <input
              type="file"
              ref={fileInputRef}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  onNotify?.(`Selected avatar: ${file.name}`);
                }
              }}
              className="hidden"
              accept="image/*"
            />
            <Button
              appearance="outline"
              className="text-sm h-8 px-3"
              onClick={() => fileInputRef.current?.click()}
            >
              Change Avatar
            </Button>
          </div>
        </div>

        {isEditingName ? (
          <div className="space-y-3">
            <Input
              label="Name"
              type="text"
              className="h-11"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              placeholder={DEFAULT_USER_PROFILE.name}
            />
            <div className="flex justify-end gap-2">
              <Button
                appearance="outline"
                className="text-sm h-8 px-3"
                onClick={() => {
                  setDraftName(displayName);
                  setIsEditingName(false);
                }}
              >
                Cancel
              </Button>
              <Button
                className="text-sm h-8 px-3 bg-gray-800 hover:bg-gray-900"
                onClick={() => {
                  if (draftName.trim()) {
                    setDisplayName(draftName.trim());
                  }
                  setIsEditingName(false);
                }}
              >
                Save
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row gap-4 sm:items-center justify-between py-2">
            <div>
              <p className="text-xs text-text-100 mb-1">Full Name</p>
              <p className="text-sm font-medium text-title-50">{displayName}</p>
            </div>
            <Button
              appearance="outline"
              className="text-sm h-8 px-3"
              onClick={() => setIsEditingName(true)}
            >
              Edit Name
            </Button>
          </div>
        )}

        <div className="py-2">
          <p className="text-xs text-text-100 mb-1">Your email address</p>
          <p className="text-sm font-medium text-title-50">
            {DEFAULT_USER_PROFILE.accountEmail}
          </p>
        </div>

        {isChangingPassword ? (
          <div className="space-y-4 pt-2">
            <Input
              label="New password"
              type="password"
              placeholder="••••••••"
              className="placeholder:text-xl placeholder:leading-none h-11"
            />
            <Input
              label="Confirm password"
              type="password"
              placeholder="••••••••"
              className="placeholder:text-xl placeholder:leading-none h-11"
            />
            <div className="flex justify-end gap-2">
              <Button
                appearance="outline"
                className="px-3 h-8"
                onClick={() => setIsChangingPassword(false)}
              >
                Cancel
              </Button>
              <Button
                className="text-sm h-8 px-3 bg-gray-800 hover:bg-gray-900"
                onClick={() => {
                  setIsChangingPassword(false);
                  onNotify?.("Password updated.");
                }}
              >
                Change Password
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row gap-4 sm:items-center justify-between py-2">
            <div>
              <p className="text-xs text-text-100 mb-1">Change password</p>
              <p className="text-sm font-medium text-title-50 tracking-tighter">
                ••••••••••
              </p>
            </div>
            <Button
              appearance="outline"
              className="text-sm h-8 px-3"
              onClick={() => setIsChangingPassword(true)}
            >
              Change Password
            </Button>
          </div>
        )}

        <div className="border-t border-base-100 my-4" />

        <div className="flex flex-col sm:flex-row gap-4 sm:items-center justify-between py-2">
          <div>
            <p className="text-sm font-medium text-title-50">
              Export your Data
            </p>
            <p className="text-xs text-text-100">
              You can download all account data
            </p>
          </div>
          <Button
            appearance="outline"
            className="text-sm h-8 px-3"
            onClick={() => onNotify?.("Account data export started.")}
          >
            Export
          </Button>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 sm:items-center justify-between py-2">
          <div>
            <p className="text-sm font-medium text-title-50">Sign out</p>
            <p className="text-xs text-text-100">
              Log out of your account on this device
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
            Sign Out
          </Button>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 sm:items-center justify-between py-2">
          <div>
            <p className="text-sm font-medium text-title-50">Delete Account</p>
            <p className="text-xs text-text-100">
              Deletions are immediate and cannot be undone.
            </p>
          </div>
          <Button
            appearance="outline"
            variant="danger"
            className="text-sm h-8 px-3"
            onClick={() => onNotify?.("Account deletion is disabled in demo.")}
          >
            Delete
          </Button>
        </div>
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
                  : "hover:bg-background-soft-100 hover:shadow-xs"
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
                  : "hover:bg-background-soft-100 hover:shadow-xs"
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
                  : "hover:bg-background-soft-100 hover:shadow-xs"
              )}
            >
              <MoonIcon />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div>
            <h4 className="text-sm font-medium text-title-50">Language</h4>
            <p className="text-xs text-text-100">
              Choose your preferred language
            </p>
          </div>
          <select className="bg-background-50 border border-base-100 rounded-lg px-3 py-1.5 text-sm text-title-50 outline-none w-[120px] focus:ring-2 focus:ring-primary-500/20 transition-all cursor-pointer">
            {LANGUAGE_OPTIONS.map((lang) => (
              <option key={lang}>{lang}</option>
            ))}
          </select>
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

function PlanTab({
  onClose,
  onNotify,
}: {
  onClose: () => void;
  onNotify?: (message: string) => void;
}) {
  return (
    <div className="flex-1 flex flex-col min-h-0 w-full">
      <div className="py-3 border-b flex justify-between items-center border-base-100 bg-background-50 z-10">
        <h3 className="text-xl font-medium text-title-50">Plan &amp; Billings</h3>
        <Button
          variant="ghost"
          iconOnly
          size="xs"
          className="text-text-100 hover:text-title-50"
          onClick={onClose}
          aria-label="Close plan"
        >
          <CloseIcon className="size-6" />
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto py-6 space-y-6 pr-1">
        <div className="flex flex-col sm:flex-row gap-4 sm:items-center justify-between pb-5 border-b border-base-100">
          <div>
            <h4 className="text-base font-semibold text-title-50">Free Plan</h4>
            <p className="text-sm text-text-100">
              Try the core experience for free
            </p>
          </div>
          <Button
            variant="primary"
            className="bg-gray-900 text-sm hover:bg-gray-950 text-white h-8 px-3"
            onClick={() => onNotify?.("Upgrade options coming soon.")}
          >
            Upgrade
          </Button>
        </div>

        <div className="bg-background-soft-50 rounded-lg p-5 border border-base-50">
          <h4 className="text-base font-medium text-title-50 mb-1">
            Free Plan
          </h4>
          <p className="text-sm text-text-100 mb-4 font-medium">
            Included features:
          </p>
          <ul className="space-y-2">
            {FREE_PLAN_FEATURES.map((feature, index) => (
              <li
                key={index}
                className="flex items-start gap-3 text-sm text-text-50"
              >
                <span className="mt-1.5 size-1.5 rounded-full bg-text-50 shrink-0" />
                {feature}
              </li>
            ))}
          </ul>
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

function SettingsModalBody({
  onClose,
  initialTab = "account",
  onLogout,
  onNotify,
}: Omit<SettingsModalProps, "isOpen">) {
  const [activeTab, setActiveTab] = useState<SettingsTabId>(initialTab);
  const { theme, setTheme } = useTheme();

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
    {
      id: "plan",
      label: "Plan & Billing",
      icon: <WalletIcon className="size-5" />,
    },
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
      case "plan":
        return <PlanTab onClose={onClose} onNotify={onNotify} />;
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
                "w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer",
                activeTab === tab.id
                  ? "bg-background-soft-100 text-title-50 shadow-sm"
                  : "text-text-100 hover:bg-background-soft-100 hover:text-text-50"
              )}
            >
              <span
                className={cn(
                  "size-5",
                  activeTab === tab.id ? "text-text-50" : "text-text-100"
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
        <ModalBody className="flex-1 flex flex-col px-5 lg:px-8 bg-background-50 rounded-xl pt-0">
          <div className="mx-2 flex-1 flex flex-col">
            {renderTabContent()}
          </div>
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
