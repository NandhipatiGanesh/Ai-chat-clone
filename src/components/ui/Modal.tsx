"use client";

import React from "react";
import {
  ModalOverlay,
  Modal as AriaModal,
  Dialog,
  Heading,
  Button as AriaButton,
  type ModalOverlayProps,
  type DialogProps,
  type HeadingProps,
} from "react-aria-components";
import { cn } from "@/lib/utils";
import { CloseIcon } from "@/components/icons/Icons";

export function ModalOverlayBackdrop({
  className,
  ...props
}: ModalOverlayProps) {
  return (
    <ModalOverlay
      className={cn(
        "fixed inset-0 z-99 bg-black/50 backdrop-blur-sm",
        "transition-opacity duration-200",
        "data-entering:opacity-0",
        "data-exiting:opacity-0",
        className as string
      )}
      {...props}
    />
  );
}

interface ModalContentProps extends Omit<DialogProps, "children"> {
  children: React.ReactNode | ((opts: { close: () => void }) => React.ReactNode);
  showCloseButton?: boolean;
  modalClassName?: string;
}

export function ModalContent({
  children,
  className,
  showCloseButton = true,
  modalClassName,
  ...props
}: ModalContentProps) {
  return (
    <AriaModal
      className={cn(
        "fixed top-1/2 left-1/2 z-50 w-[calc(100%-32px)] sm:w-full max-w-lg -translate-x-1/2 -translate-y-1/2 outline-none transition-all duration-200 data-entering:scale-95 data-entering:opacity-0 data-exiting:scale-95 data-exiting:opacity-0",
        modalClassName
      )}
    >
      <Dialog
        className={cn(
          "w-full relative rounded-2xl border border-base-100 p-5 bg-background-100 shadow-lg outline-none",
          className as string
        )}
        {...props}
      >
        {({ close }) => (
          <>
            {typeof children === "function" ? children({ close }) : children}
            {showCloseButton && (
              <AriaButton
                onPress={close}
                aria-label="Close"
                className="absolute top-4 right-4 flex size-7 items-center justify-center rounded-full text-text-100 opacity-70 outline-none transition-opacity hover:opacity-100 focus-visible:ring-2 focus-visible:ring-primary-500 disabled:pointer-events-none [&>svg]:size-5 cursor-pointer"
              >
                <CloseIcon />
                <span className="sr-only">Close</span>
              </AriaButton>
            )}
          </>
        )}
      </Dialog>
    </AriaModal>
  );
}

export function ModalHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="dialog-header"
      className={cn("flex flex-col gap-1.5 text-left", className)}
      {...props}
    />
  );
}

export function ModalTitle({ className, ...props }: HeadingProps) {
  return (
    <Heading
      slot="title"
      className={cn(
        "text-lg font-semibold leading-none text-title-50",
        className as string
      )}
      {...props}
    />
  );
}

export function ModalDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      data-slot="dialog-description"
      className={cn("text-sm text-text-100", className)}
      {...props}
    />
  );
}

export function ModalBody({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="dialog-body"
      className={cn("py-4 text-sm text-text-100", className)}
      {...props}
    />
  );
}

export function ModalFooter({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "flex flex-col-reverse gap-2 pt-4 sm:flex-row sm:justify-end",
        className
      )}
      {...props}
    />
  );
}
