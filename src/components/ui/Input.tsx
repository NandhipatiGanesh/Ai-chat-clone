"use client";

import React, { useId } from "react";
import { tv } from "tailwind-variants";
import { cn } from "@/lib/utils";

const inputVariants = tv({
  base: "bg-input-background peer max-w-full rounded-2xl border px-4 py-2.5 text-title-50 placeholder:text-input-placeholder-text focus:ring-4 disabled:border-base-100 disabled:text-input-disabled-text disabled:placeholder:text-input-disabled-text outline-none w-full",
  variants: {
    state: {
      default:
        "focus:border-input-primary-focus-border focus:ring-input-primary-focus-border/20 border-base-200",
      error:
        "border-input-error-focus-border focus:ring-input-error-focus-border/20",
      success:
        "border-input-success-focus-border focus:ring-input-success-focus-border/20",
    },
  },
});

const hintVariants = tv({
  base: "text-sm font-normal peer-disabled:text-input-disabled-text",
  variants: {
    state: {
      default: "text-text-50",
      error: "text-input-error",
      success: "text-input-success",
    },
  },
});

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  state?: "default" | "error" | "success";
  hint?: string;
}

export function Input({
  label,
  state = "default",
  hint,
  className,
  ...props
}: InputProps) {
  const id = useId();

  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-2 w-full",
        props.disabled && "cursor-not-allowed"
      )}
    >
      {label && (
        <label
          htmlFor={id}
          className="max-w-fit text-sm font-medium text-input-label-text select-none"
        >
          {label}
        </label>
      )}
      <input
        id={id}
        className={cn(inputVariants({ state }), className)}
        {...props}
      />
      {hint && <p className={hintVariants({ state })}>{hint}</p>}
    </div>
  );
}
