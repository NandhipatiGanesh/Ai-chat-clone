"use client";

import { FallenLogo } from "@/components/brand/FallenLogo";
import React from "react";
import { MenuHamburgerIcon } from "@/components/icons/Icons";

interface MobileHeaderProps {
  onMenuClick: () => void;
}

export function MobileHeader({ onMenuClick }: MobileHeaderProps) {

  return (
    <header className="flex items-center justify-between border-b border-base-100 bg-background-50 p-4 lg:hidden">
      <FallenLogo />
      <div className="w-8" />
      <button
        type="button"
        onClick={onMenuClick}
        aria-label="Open menu"
        className="text-title-50 cursor-pointer p-1"
      >
        <MenuHamburgerIcon />
      </button>
    </header>
  );
}
