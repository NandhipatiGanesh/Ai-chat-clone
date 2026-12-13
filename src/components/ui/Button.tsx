"use client";

import React from "react";
import { tv, type VariantProps } from "tailwind-variants";
import { cn } from "@/lib/utils";

const buttonVariants = tv({
  base: "flex items-center justify-center gap-3 rounded-2xl font-medium transition focus:ring-3 disabled:pointer-events-none [&>svg]:text-current! outline-none cursor-pointer",
  variants: {
    variant: {
      primary: "",
      danger: "",
      success: "",
      ghost: "",
    },
    appearance: {
      fill: "",
      outline: "",
    },
    iconOnly: {
      true: "",
      false: "",
    },
    size: {
      xs: "text-xs [&>svg]:size-5",
      sm: "text-sm [&>svg]:size-5",
      md: "[&>svg]:size-6",
      lg: "[&>svg]:size-6",
    },
  },
  compoundVariants: [
    {
      variant: ["primary", "danger", "success"],
      appearance: "fill",
      class:
        "text-white-100 disabled:bg-button-disabled-background disabled:text-button-disabled-text",
    },
    {
      variant: ["primary", "danger", "success"],
      appearance: "outline",
      class:
        "disabled:bg-button-outline-disabled-background border disabled:border-button-outline-disabled-border disabled:text-button-outline-disabled-text",
    },
    {
      variant: "primary",
      appearance: "fill",
      class:
        "focus:ring-button-primary-focus-ring bg-button-primary-background hover:bg-button-primary-hover-background text-button-primary-text",
    },
    {
      variant: "primary",
      appearance: "outline",
      class:
        "border-button-outline-border bg-button-outline-background text-button-outline-text hover:bg-button-outline-hover-background hover:text-button-outline-hover-text focus:ring-button-outline-focus-ring",
    },
    {
      variant: "danger",
      appearance: "fill",
      class:
        "bg-button-error-background hover:bg-button-error-hover-background focus:ring-button-error-focus-ring text-button-error-text",
    },
    {
      variant: "danger",
      appearance: "outline",
      class:
        "border-button-error-outline-border bg-button-error-outline-background text-button-error-outline-text hover:bg-button-error-outline-hover-background hover:text-button-error-outline-hover-text focus:ring-button-error-outline-focus-ring",
    },
    {
      variant: "success",
      appearance: "fill",
      class:
        "bg-button-success-background hover:bg-button-success-hover-background focus:ring-button-success-focus-ring text-button-success-text",
    },
    {
      variant: "success",
      appearance: "outline",
      class:
        "border-button-success-outline-border bg-button-success-outline-background text-button-success-outline-text hover:bg-button-success-outline-hover-background focus:ring-button-success-outline-focus-ring",
    },
    {
      variant: "ghost",
      class:
        "focus:ring-primary-400 text-button-ghost-text hover:bg-button-ghost-hover-background hover:text-button-ghost-hover-text focus:ring-2",
    },
    { iconOnly: true, size: "xs", class: "size-8" },
    { iconOnly: true, size: "sm", class: "size-10" },
    { iconOnly: false, size: ["xs", "sm"], class: "px-3.5" },
    { iconOnly: true, size: "md", class: "size-11" },
    { iconOnly: false, size: "md", class: "px-4" },
    { iconOnly: true, size: "lg", class: "size-12" },
    { iconOnly: false, size: "lg", class: "px-5" },
    { iconOnly: false, class: "py-2.5" },
  ],
  defaultVariants: {
    variant: "primary",
    appearance: "fill",
    iconOnly: false,
    size: "md",
  },
});

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export function Button({
  variant,
  appearance,
  iconOnly,
  size,
  className,
  children,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(buttonVariants({ variant, appearance, iconOnly, size }), className)}
      {...props}
    >
      {children}
    </button>
  );
}
