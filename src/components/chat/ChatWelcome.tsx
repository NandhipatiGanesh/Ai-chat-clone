"use client";

import React from "react";
import { ChatInputBox, type ComposerProps } from "./ChatInputBox";

export function ChatWelcome({ composer }: { composer: ComposerProps }) {
  return (
    <div className="bg-background-50 flex h-[calc(100%-1.5rem)] items-center justify-center p-4 lg:p-10 m-3 rounded-xl">
      <div className="mx-auto w-full max-w-3xl">
        <div className="mx-auto mb-8 lg:mb-11 max-w-md text-center">
          <h1 className="from-primary-500 to-primary-300 mb-3 bg-linear-to-r bg-clip-text text-2xl lg:text-3xl leading-9 font-normal text-transparent">
            Hey, How Can I Assist?
          </h1>
          <p className="text-text-100 text-sm leading-5">
            Chat with Fallen on your own models. Search the web, ask about
            images, or get help with code.
          </p>
        </div>

        <ChatInputBox variant="centered" {...composer} />
      </div>
    </div>
  );
}
