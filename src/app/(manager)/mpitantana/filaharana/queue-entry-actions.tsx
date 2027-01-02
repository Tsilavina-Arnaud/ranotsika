"use client";

import { useActionState, useState, useTransition } from "react";
import { MoreHorizontal } from "lucide-react";
import { updateQueueEntryStatusAction } from "../actions";
import { Button, buttonStyles } from "@/components/ui/button";
import { Modal, ModalClose, ModalContent, ModalDescription, ModalTitle, ModalTrigger } from "@/components/ui/overlays";
import { cn } from "@/lib/utils";

export type QueueActionOption = {
  action: string;
  label: string;
  hint: string;
  variant: "outline" | "primary" | "danger";
};

function QueueActionForm({
  entryId,
  option,
  onDone,
  primary = false,
}: {
  entryId: string;
  option: QueueActionOption;
  onDone?: () => void;
  primary?: boolean;
}) {
  const [, startTransition] = useTransition();
  const [, formAction, isPending] = useActionState<void, FormData>(
    async (_, formData) => {
      await updateQueueEntryStatusAction(formData);
      if (onDone) startTransition(onDone);
    },
    undefined,
  );

  return (
    <form action={formAction}>
      <input type="hidden" name="entryId" value={entryId} />
      <input type="hidden" name="action" value={option.action} />
      <button
        type="submit"
        disabled={isPending}
        className={cn(
          buttonStyles({ variant: option.variant, size: primary ? "sm" : "md" }),
          primary ? undefined : "flex w-full items-center justify-between gap-3 rounded-xl px-4 py-3 text-left",
        )}
      >
        <span className="font-semibold">{option.label}</span>
        {primary ? null : <span className="text-xs font-normal opacity-80">{option.hint}</span>}
      </button>
    </form>
  );
}

export function QueueEntryActions({
  entryId,
  ticketCode,
  customerName,
  statusLabel,
  primary,
  actions,
}: {
  entryId: string;
  ticketCode: string;
  customerName: string;
  statusLabel: string;
  primary?: QueueActionOption;
  actions: QueueActionOption[];
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex items-center justify-end gap-1.5">
      {primary ? <QueueActionForm entryId={entryId} option={primary} primary /> : null}
      <Modal open={open} onOpenChange={setOpen}>
        <ModalTrigger asChild>
          <Button variant="outline" size="sm" className="px-2.5" aria-label={`Hetsika ho an’ny laharana ${ticketCode}`}>
            <MoreHorizontal className="h-4 w-4" /> Hetsika
          </Button>
        </ModalTrigger>
        <ModalContent className="max-w-md">
          <ModalTitle className="text-lg font-bold text-heading">Laharana {ticketCode}</ModalTitle>
          <ModalDescription className="mt-1 text-sm text-muted">{customerName} • {statusLabel}</ModalDescription>
          <div className="mt-5 space-y-2">
            {actions.map((option) => (
              <QueueActionForm key={option.action} entryId={entryId} option={option} onDone={() => setOpen(false)} />
            ))}
          </div>
          <div className="mt-4 flex justify-end">
            <ModalClose asChild>
              <button type="button" className={buttonStyles({ variant: "ghost", size: "sm" })}>Aoka ihany</button>
            </ModalClose>
          </div>
        </ModalContent>
      </Modal>
    </div>
  );
}
