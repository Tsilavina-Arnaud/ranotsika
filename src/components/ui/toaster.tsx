"use client";

import { Toaster as SonnerToaster } from "sonner";

export function Toaster() {
  return (
    <SonnerToaster
      position="bottom-right"
      toastOptions={{
        classNames: {
          toast: "!rounded-xl !border !border-border !bg-surface !text-foreground !shadow-[0_12px_32px_rgba(8,43,99,0.14)]",
          title: "!font-bold",
          description: "!text-muted",
          success: "!border-success/30",
          error: "!border-danger/30",
        },
      }}
    />
  );
}
