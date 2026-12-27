"use client";

import { useActionState, type ReactNode } from "react";
import { AlertTriangle, Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { Alert } from "@/components/ui/feedback";
import { buttonStyles } from "@/components/ui/button";
import { Modal, ModalClose, ModalContent, ModalDescription, ModalTitle, ModalTrigger } from "@/components/ui/overlays";
import type { AdminActionState } from "@/app/(admin)/admin/actions";

export function ActionStateFeedback({ state }: { state: AdminActionState }) {
  return (
    <>
      {state.error ? <Alert variant="danger">{state.error}</Alert> : null}
      {state.success ? <Alert variant="success">{state.success}</Alert> : null}
    </>
  );
}

export function CrudModal({
  label,
  ariaLabel,
  icon,
  variant = "outline",
  size = "sm",
  title,
  description,
  wide = false,
  children,
}: {
  label?: string;
  ariaLabel: string;
  icon?: ReactNode;
  variant?: "primary" | "accent" | "outline" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "icon";
  title: string;
  description?: string;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <Modal>
      <ModalTrigger asChild>
        <button
          type="button"
          title={ariaLabel}
          aria-label={ariaLabel}
          className={buttonStyles({ variant, size, className: size === "icon" ? "h-8 w-8 rounded-lg px-0" : undefined })}
        >
          {icon}
          {label}
        </button>
      </ModalTrigger>
      <ModalContent className={`max-h-[88vh] overflow-y-auto ${wide ? "max-w-3xl" : "max-w-xl"}`}>
        <ModalTitle className="pr-6 text-lg font-bold text-heading">{title}</ModalTitle>
        {description ? <ModalDescription className="mt-1 text-sm text-muted">{description}</ModalDescription> : null}
        <div className="mt-5">{children}</div>
      </ModalContent>
    </Modal>
  );
}

export function CrudCreateButton({ label, children, title, description }: { label: string; children: ReactNode; title: string; description?: string }) {
  return (
    <CrudModal label={label} ariaLabel={label} icon={<Plus className="h-4 w-4" />} variant="primary" size="md" title={title} description={description} wide>
      {children}
    </CrudModal>
  );
}

export function CrudEditTrigger({ ariaLabel, children, title, description }: { ariaLabel: string; children: ReactNode; title: string; description?: string }) {
  return (
    <CrudModal ariaLabel={ariaLabel} icon={<Pencil className="h-4 w-4" />} variant="outline" size="icon" title={title} description={description} wide>
      {children}
    </CrudModal>
  );
}

export function CrudViewTrigger({ ariaLabel, children, title, description }: { ariaLabel: string; children: ReactNode; title: string; description?: string }) {
  return (
    <CrudModal ariaLabel={ariaLabel} icon={<Eye className="h-4 w-4" />} variant="ghost" size="icon" title={title} description={description}>
      {children}
    </CrudModal>
  );
}

export function ConfirmDeleteModal({
  action,
  entityName,
  ariaLabel,
}: {
  action: (state: AdminActionState, formData: FormData) => Promise<AdminActionState>;
  entityName: string;
  ariaLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <Modal>
      <ModalTrigger asChild>
        <button
          type="button"
          title={ariaLabel}
          aria-label={ariaLabel}
          className={buttonStyles({ variant: "danger", size: "icon", className: "h-8 w-8 rounded-lg px-0" })}
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </ModalTrigger>
      <ModalContent className="max-w-md">
        <ModalTitle className="pr-6 text-lg font-bold text-heading">Hamafa ity firaketana ity?</ModalTitle>
        <ModalDescription className="mt-2 text-sm leading-6 text-muted">
          <strong className="text-heading">{entityName}</strong> — tsy ho hita intsony amin’ny lisitra izy, fa voatahiry ao amin’ny firaketana ny hetsika.
        </ModalDescription>
        <form action={formAction} className="mt-5 space-y-4">
          <ActionStateFeedback state={state} />
          <Alert variant="warning" title="Fanamafisana">
            <span className="inline-flex items-center gap-1.5"><AlertTriangle className="h-4 w-4 shrink-0" /> Ity hetsika ity dia azo avadika amin’ny alalan’ny firaketana ihany.</span>
          </Alert>
          <div className="flex justify-end gap-2">
            <ModalClose asChild>
              <button type="button" className={buttonStyles({ variant: "outline", size: "sm" })}>Aoka ihany</button>
            </ModalClose>
            <button type="submit" disabled={pending} className={buttonStyles({ variant: "danger", size: "sm" })}>
              {pending ? "Famafana..." : "Hamafa"}
            </button>
          </div>
        </form>
      </ModalContent>
    </Modal>
  );
}
