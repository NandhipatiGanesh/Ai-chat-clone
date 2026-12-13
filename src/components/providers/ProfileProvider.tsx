"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, type ApiProfile } from "@/lib/api";
import { cn } from "@/lib/utils";

interface ProfileContextValue {
  profile: ApiProfile | null;
  /** Replace the profile after a successful save. */
  setProfile: (profile: ApiProfile) => void;
}

const ProfileContext = createContext<ProfileContextValue>({
  profile: null,
  setProfile: () => {},
});

/** Loads your profile from the database once and shares it with the whole app. */
export function ProfileProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfileState] = useState<ApiProfile | null>(null);

  useEffect(() => {
    let active = true;
    api.getProfile().then((p) => active && setProfileState(p)).catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const setProfile = useCallback((p: ApiProfile) => setProfileState(p), []);

  return (
    <ProfileContext.Provider value={{ profile, setProfile }}>
      {children}
    </ProfileContext.Provider>
  );
}

export const useProfile = () => useContext(ProfileContext);

/** First letters of the first and last name, e.g. "Ganesh N" -> "GN". */
function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : (parts[0] ?? "?").slice(0, 2);
  return letters.toUpperCase();
}

/** Your profile photo, or your initials on a coloured circle. */
export function ProfileAvatar({ className }: { className?: string }) {
  const { profile } = useProfile();
  if (profile?.avatar_url) {
    return (
      <img
        src={profile.avatar_url}
        alt=""
        className={cn("size-10 shrink-0 rounded-full object-cover", className)}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={cn(
        "bg-primary-500/15 text-primary-500 flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-medium",
        className
      )}
    >
      {profile ? initials(profile.name) : ""}
    </span>
  );
}
