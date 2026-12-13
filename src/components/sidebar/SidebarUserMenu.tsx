"use client";

import React from "react";
import {
  Button as AriaButton,
  Dialog,
  DialogTrigger,
  Popover,
} from "react-aria-components";
import type { SettingsTabId } from "@/data/settings";
import {
  ProfileAvatar,
  useProfile,
} from "@/components/providers/ProfileProvider";
import {
  HeadsetIcon,
  LogoutIcon,
  MoonIcon,
  SettingsGearIcon,
  SunIcon,
  SunOutlineIcon,
  SystemMonitorIcon,
} from "@/components/icons/Icons";
import { type ThemeMode } from "@/components/providers/ThemeProvider";
import { dropdownStyles } from "@/components/ui/Dropdown";
import { cn } from "@/lib/utils";

interface SidebarUserMenuProps {
  isExpanded: boolean;
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  onLogout: () => void;
  onOpenSettings: (tab?: SettingsTabId) => void;
}

export function SidebarUserMenu({
  isExpanded,
  theme,
  setTheme,
  onLogout,
  onOpenSettings,
}: SidebarUserMenuProps) {
  const { profile } = useProfile();
  return (
    <div className="relative mt-4">
      <DialogTrigger>
        <AriaButton
          className={cn(
            "relative z-20 overflow-hidden rounded-2xl transition-colors w-full focus:outline-none cursor-pointer py-3",
            isExpanded
              ? "px-4 bg-background-soft-100 hover:bg-background-soft-100"
              : "px-0 flex justify-center",
          )}
        >
          <div
            className={cn(
              "relative z-20 flex items-center",
              isExpanded ? "justify-between w-full" : "justify-center",
            )}
          >
            <div
              className={cn(
                "flex items-center",
                isExpanded ? "gap-3" : "justify-center",
              )}
            >
              <ProfileAvatar />
              {isExpanded && (
                <div className="min-w-0 text-left">
                  <h3 className="text-text-50 font-medium line-clamp-1 text-sm">
                    {profile?.name ?? ""}
                  </h3>
                  {profile?.email && (
                    <p className="text-text-100 text-xs text-left line-clamp-1">
                      {profile.email}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          {isExpanded && (
            <img
              src="/images/ai-sidebar/shape.jpg"
              className="absolute top-0 right-0 z-10 h-full w-full object-cover pointer-events-none opacity-85 dark:opacity-15"
              alt=""
            />
          )}
        </AriaButton>

        <Popover
          placement="top"
          className={cn(
            dropdownStyles.dropdown,
            "z-80 w-64 mb-2 shadow-sm bg-background-50 overflow-hidden outline-hidden p-0",
          )}
        >
          <Dialog className="outline-none">
            {({ close }) => (
              <div className="outline-none">
                <div className="flex items-center gap-3 px-3 py-3 border-b border-base-50 bg-background-50/50">
                  <ProfileAvatar />
                  <div className="overflow-hidden">
                    <p className="text-sm font-semibold text-title-50 line-clamp-1">
                      {profile?.name ?? ""}
                    </p>
                    {profile?.email && (
                      <p className="text-xs text-text-100 line-clamp-1">
                        {profile.email}
                      </p>
                    )}
                  </div>
                </div>

                <div className="p-1.5 outline-hidden">
                  <button
                    type="button"
                    onClick={() => {
                      close();
                      onOpenSettings("account");
                    }}
                    className="group text-text-50 hover:text-title-50 hover:bg-dropdown-hover-background flex w-full items-center py-2.5 px-3 rounded-2xl gap-3 text-sm cursor-pointer outline-hidden transition-colors"
                  >
                    <SettingsGearIcon />
                    <span>Settings</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      close();
                      onOpenSettings("resources");
                    }}
                    className="group text-text-50 hover:text-title-50 hover:bg-dropdown-hover-background flex w-full items-center py-2.5 px-3 rounded-2xl gap-3 text-sm cursor-pointer outline-hidden transition-colors"
                  >
                    <HeadsetIcon />
                    <span>Help centers</span>
                  </button>
                  <div className="text-text-50 flex w-full items-center justify-between px-3 py-2.5 text-sm rounded-2xl">
                    <span className="flex items-center gap-2">
                      <SunOutlineIcon />
                      Theme
                    </span>
                    <div className="flex items-center rounded-full border border-base-100 h-8 p-0.5">
                      <button
                        type="button"
                        aria-label="System theme"
                        onClick={() => setTheme("system")}
                        className={cn(
                          "cursor-pointer rounded-full inline-flex items-center justify-center p-1.5 h-7 w-7 transition-all",
                          theme === "system"
                            ? "bg-background-soft-100 shadow-xs text-title-50"
                            : "text-title-50 hover:bg-background-soft-100 hover:shadow-xs",
                        )}
                      >
                        <SystemMonitorIcon />
                      </button>
                      <button
                        type="button"
                        aria-label="Light theme"
                        onClick={() => setTheme("light")}
                        className={cn(
                          "cursor-pointer rounded-full inline-flex items-center justify-center p-1.5 h-7 w-7 transition-all",
                          theme === "light"
                            ? "bg-background-soft-100 shadow-xs text-title-50"
                            : "text-title-50 hover:bg-background-soft-100 hover:shadow-xs",
                        )}
                      >
                        <SunIcon />
                      </button>
                      <button
                        type="button"
                        aria-label="Dark theme"
                        onClick={() => setTheme("dark")}
                        className={cn(
                          "cursor-pointer rounded-full p-1.5 h-7 w-7 inline-flex items-center justify-center transition-all",
                          theme === "dark"
                            ? "bg-background-soft-100 shadow-xs text-title-50"
                            : "text-title-50 hover:bg-background-soft-100 hover:shadow-xs",
                        )}
                      >
                        <MoonIcon />
                      </button>
                    </div>
                  </div>
                </div>

                <div className="p-1 outline-hidden border-t border-base-50">
                  <button
                    type="button"
                    onClick={() => {
                      close();
                      onLogout();
                    }}
                    className="group text-text-50 hover:text-title-50 hover:bg-dropdown-hover-background flex w-full items-center py-2.5 px-3 rounded-2xl gap-3 cursor-pointer text-sm outline-hidden transition-colors"
                  >
                    <LogoutIcon className="size-4.5" />
                    <span>Sign out</span>
                  </button>
                </div>
              </div>
            )}
          </Dialog>
        </Popover>
      </DialogTrigger>
    </div>
  );
}
