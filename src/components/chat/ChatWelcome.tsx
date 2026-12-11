"use client";

import React from "react";
import { ChatInputBox } from "./ChatInputBox";
import type { ApiModel } from "@/lib/api";

interface ChatWelcomeProps {
  inputValue: string;
  setInputValue: (value: string) => void;
  onSend: (overrideText?: string) => void;
  models: ApiModel[];
  selectedModel: string;
  onSelectModel: (model: string) => void;
}

export function ChatWelcome({
  inputValue,
  setInputValue,
  onSend,
  models,
  selectedModel,
  onSelectModel,
}: ChatWelcomeProps) {
  return (
    <div className="bg-background-50 flex h-[calc(100%-1.5rem)] items-center justify-center p-4 lg:p-10 m-3 rounded-xl">
      <div className="mx-auto w-full max-w-3xl">
        <div className="mx-auto mb-8 lg:mb-11 max-w-md text-center">
          <h1 className="from-primary-500 to-primary-300 mb-3 bg-linear-to-r bg-clip-text text-2xl lg:text-3xl leading-9 font-normal text-transparent">
            Hey, How Can I Assist?
          </h1>
          <p className="text-text-100 text-sm leading-5">
            AI Chat is our smartest and fastest chatbot — built to give you
            accurate, helpful answers every time.
          </p>
        </div>

        <ChatInputBox
          variant="centered"
          inputValue={inputValue}
          setInputValue={setInputValue}
          onSend={onSend}
          models={models}
          selectedModel={selectedModel}
          onSelectModel={onSelectModel}
        />
      </div>
    </div>
  );
}
