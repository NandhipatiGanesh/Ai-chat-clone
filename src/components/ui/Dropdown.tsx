"use client";

import React from "react";
import {
  MenuTrigger,
  SubmenuTrigger,
  Button as AriaButton,
  Popover,
  Menu,
  MenuItem,
  type MenuTriggerProps,
  type ButtonProps as AriaButtonProps,
  type PopoverProps,
  type MenuItemProps,
  type MenuProps,
} from "react-aria-components";
import { cn } from "@/lib/utils";
import { CheckIcon } from "@/components/icons/Icons";

export const dropdownStyles = {
  dropdown: "bg-background-50 border-base-50 rounded-2xl border p-1",
  dropdownItem:
    "hover:bg-background-soft-100 text-title-50 text-sm font-medium cursor-pointer rounded-xl flex items-center transition-colors px-2 py-1.5",
  buttonIcon:
    "text-title-50 size-9 hover:bg-background-soft-100 rounded-full inline-flex items-center justify-center transition-colors cursor-pointer",
};

export function Dropdown(props: MenuTriggerProps) {
  return <MenuTrigger {...props} />;
}

export const DropdownSubmenu = SubmenuTrigger;
export const DropdownPopover = Popover;

export function DropdownTrigger({ className, ...props }: AriaButtonProps) {
  return (
    <AriaButton
      className={cn("outline-none", className as string)}
      {...props}
    />
  );
}

interface DropdownContentProps<T extends object> {
  children: React.ReactNode;
  className?: string;
  placement?: PopoverProps["placement"];
  menuProps?: MenuProps<T>;
}

export function DropdownContent<T extends object>({
  children,
  className,
  placement,
  menuProps,
}: DropdownContentProps<T>) {
  return (
    <Popover placement={placement} className="z-80 outline-none">
      <Menu
        {...menuProps}
        className={cn(
          "outline-hidden rounded-2xl overflow-clip min-w-40 bg-dropdown-background",
          className
        )}
      >
        {children}
      </Menu>
    </Popover>
  );
}

export function DropdownMenu<T extends object>({
  className,
  ...props
}: MenuProps<T>) {
  return <Menu className={cn("outline-hidden", className as string)} {...props} />;
}

export function DropdownItem({ className, ...props }: MenuItemProps) {
  return (
    <MenuItem
      {...props}
      className={cn(
        "group text-text-50 focus:text-title-50 focus:bg-dropdown-hover-background flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 outline-hidden",
        className as string
      )}
    />
  );
}

export interface SelectOptionItem {
  id: string;
  label: string;
  value: string;
  icon: React.ReactNode;
}

export function DropdownOptionItem({
  item,
  isSelected,
  onClick,
  className = "",
  showCheck = true,
}: {
  item: SelectOptionItem;
  isSelected: boolean;
  onClick: () => void;
  className?: string;
  showCheck?: boolean;
}) {
  return (
    <DropdownItem
      onAction={onClick}
      className={cn(
        dropdownStyles.dropdownItem,
        className,
        isSelected && "bg-background-soft-100"
      )}
    >
      <div className="flex items-center gap-2 grow">
        {item.icon}
        <span className="text-sm">{item.label}</span>
      </div>
      <div className="flex items-center gap-1">
        {showCheck && isSelected && <CheckIcon className="size-4" />}
      </div>
    </DropdownItem>
  );
}
