import React, { useId } from "react";
import { cn } from "@/lib/utils";

/** The app's name, shown next to the mark and in replies. */
export const BRAND_NAME = "Fallen";

/**
 * Fallen's mark: the four-point sparkle. The same shape is used for the app
 * logo, the favicon (public/images/favicon.svg) and the label on replies.
 */
export function FallenMark({ size = 16, className }: { size?: number; className?: string }) {
  const gradient = `fallen-mark-${useId().replace(/:/g, "")}`;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M16 8.016C13.9242 8.14339 11.9666 9.02545 10.496 10.496C9.02545 11.9666 8.14339 13.9242 8.016 16H7.984C7.85682 13.9241 6.97483 11.9664 5.5042 10.4958C4.03358 9.02518 2.07588 8.14318 0 8.016L0 7.984C2.07588 7.85682 4.03358 6.97483 5.5042 5.5042C6.97483 4.03358 7.85682 2.07588 7.984 0L8.016 0C8.14339 2.07581 9.02545 4.03339 10.496 5.50397C11.9666 6.97455 13.9242 7.85661 16 7.984V8.016Z"
        fill={`url(#${gradient})`}
      />
      <defs>
        <radialGradient
          id={gradient}
          cx="0"
          cy="0"
          r="1"
          gradientUnits="userSpaceOnUse"
          gradientTransform="translate(1.588 6.503) rotate(18.6832) scale(17.03 136.421)"
        >
          <stop offset="0.067" stopColor="#3758F9" />
          <stop offset="0.343" stopColor="#5E84FC" />
          <stop offset="0.672" stopColor="#BECDFF" />
        </radialGradient>
      </defs>
    </svg>
  );
}

/** Mark + name, for the sidebar and mobile header. Follows light/dark theme. */
export function FallenLogo({ iconOnly = false, className }: { iconOnly?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)} aria-label={BRAND_NAME}>
      <FallenMark size={iconOnly ? 26 : 24} />
      {!iconOnly && (
        <span className="text-title-50 text-xl leading-none tracking-tight">{BRAND_NAME}</span>
      )}
    </span>
  );
}
