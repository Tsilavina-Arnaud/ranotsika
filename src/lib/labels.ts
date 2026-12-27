export const AUDIT_ACTION_LABELS: Record<string, string> = {
  REGISTER_USER: "Fanoratana ny kaonty",
  USER_REGISTERED: "Fanoratana ny kaonty",
  OTP_ISSUED: "Voatinga ny kaody",
  OTP_VERIFIED: "Fanamarinana ny kaody",
  PASSWORD_CHANGE: "Fanovana ny tenimiafina",
  PASSWORD_RESET: "Famerenana ny tenimiafina",
  MANAGER_PASSWORD_RESET: "Fanovana ny tenimiafina an'ny tompon'andraikitra",
  CREATE_WATER_POINT: "Famirapitra ny toerana rano",
  UPDATE_WATER_POINT: "Fanovana ny toerana rano",
  UPDATE_WATER_POINT_STATUS: "Fanovana ny sata ny toerana rano",
  ASSIGN_MANAGER: "Voatendry ny tompon'andraikitra",
  UNASSIGN_MANAGER: "Talehana ny tompon'andraikitra",
  DELETE_WATER_POINT: "Famafana ny toerana rano",
  CREATE_USER: "Famoronana ny kaonty",
  UPDATE_USER: "Fanovana ny kaonty",
  DELETE_USER: "Famafana ny kaonty",
  UPDATE_USER_ACCESS: "Fanovana ny alalana amboary",
  ASSIGN_SUBSCRIPTION: "Nampita ny famandrihana",
  REVIEW_PAYMENT: "Fanamarinana ny fandoavana",
  UPDATE_PAYMENT_NUMBERS: "Fanovana ny laharana fandoavana",
  INITIATE_PAYMENT: "Fanombohana ny fandoavana",
  ACTIVATE_SUBSCRIPTION: "Fanamarinana ny fandoavana ary famoronana ny famandrihana",
  PROCESS_PAYMENT_WEBHOOK: "Fisehoana ny fampitandremana fandoavana",
  RESERVE_TICKET: "Fanandrika ny laharana",
  CANCEL_TICKET: "Fanoana ny laharana",
  ADD_PHYSICAL_CLIENT: "Fampiasana mpandray tonga mivantana",
  QUEUE_CALL: "Antsoy ny laharana",
  QUEUE_APPROACH: "Manatona ny laharana",
  QUEUE_PRESENT: "Fanamarinana ny fahatongavana",
  QUEUE_SERVING: "Karahana ny laharana",
  QUEUE_DONE: "Fanarana ny laharana",
  QUEUE_ABSENT: "Fenakahana ny tonga",
  QUEUE_CANCEL: "Fanoana ny laharanan'ny mpitantana",
  QUEUE_CALL_NEXT: "Antsoy ny laharana manaraka",
  QUEUE_OPEN: "Sokafy ny filaharana",
  QUEUE_CLOSE: "Ajano ny filaharana",
  CONTACT_MESSAGE: "Fampitandremana hafatra",
  CONTACT_MESSAGE_PROCESSED: "Fanamarinana ny hafatra",
  ADMIN_DEMO_RESET: "Tahirizotra ny angona demo",
  LOGIN: "Hidira",
  LOGOUT: "Teha",
  DEFAULT: "Hetsika",
};

export const ENTITY_LABELS: Record<string, string> = {
  Payment: "Fandoavana",
  QueueEntry: "Laharana",
  Queue: "Filaharana",
  WaterPoint: "Toerana rano",
  Subscription: "Famandrihana",
  User: "Kaonty",
  Notification: "Hafatra",
  NotificationOutbox: "Heiskesana hafatra",
  NotificationLog: "Heiskesana hafatra",
  AuditLog: "Firaketana hetsika",
  PlatformSetting: "Fikirakirana",
  ContactMessage: "Hafatra",
  Session: "Sesiona",
  VerificationToken: "Kaody",
  PasswordResetToken: "Kaody famarenana",
  PaymentAttempt: "Fangatahana fandoavana",
  PaymentWebhookEvent: "Fampitandremana fandoavana",
  WaterPointManager: "Tompon'andraikitra/toerana",
  DEFAULT: "Entita",
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  MVOLA: "MVola",
  AIRTEL_MONEY: "Airtel Money",
  ORANGE_MONEY: "Orange Money",
  MANUAL_TRANSFER: "Famindrana tanana",
  MANUAL_ADMIN: "Nampidirin'ny mpitantana ambony",
};

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  PENDING: "Miandry",
  PROCESSING: "Eo am-pikarakarana",
  PENDING_REVIEW: "Miandry fanamarinan'ny mpitantana",
  VERIFYING: "Eo am-panamarinana",
  CONFIRMED: "Voamarina",
  SUCCESS: "Voamarina",
  FAILED: "Tsy nahomby",
  EXPIRED: "Lany daty",
  CANCELLED: "Nofoanana",
  CANCELED: "Nofoanana",
  REJECTED: "Nolavina",
  REFUNDED: "Naverina",
};

export const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: "Tompon'andraikitra ambony",
  MANAGER: "Tompon'andraikitra",
  USER: "Mpampiasa",
};

export const ACCOUNT_STATUS_LABELS: Record<string, string> = {
  ACTIVE: "Mavitrika",
  SUSPENDED: "Natsahatra",
};

export const PLAN_CODE_LABELS: Record<string, string> = {
  FREE: "Maimaim-poana",
  PLUS: "RANOTSIKA 20",
  UNLIMITED: "RANOTSIKA 30",
};

export const SUBSCRIPTION_STATUS_LABELS: Record<string, string> = {
  ACTIVE: "Mavitrika",
  EXPIRED: "Lany daty",
  CANCELED: "Najanona",
  PENDING: "Miandry",
};

export const WATER_POINT_STATUS_LABELS: Record<string, string> = {
  ACTIVE: "Miasa",
  SUSPENDED: "Natsahatra",
  TEMP_CLOSED: "Mikatona vetivety",
};

export const QUEUE_STATUS_LABELS: Record<string, string> = {
  WAITING: "Miandry",
  NOTIFIED: "Nampandrenesina",
  NOTIFYING: "Antsoina",
  APPROACHING: "Manatona",
  PRESENT: "Efa tonga",
  SERVING: "Eo am-panompoana",
  COMPLETED: "Vita",
  DONE: "Vita",
  SKIPPED: "Tsy tonga",
  ABSENT: "Tsy tonga",
  CANCELLED: "Nofoanana",
  CANCELED: "Nofoanana",
};

export const WATER_POINT_KIND_LABELS: Record<string, string> = {
  WATER_POINT: "Toerana rano",
  PUMP: "Pompy",
};

export function auditActionLabel(action: string): string {
  return AUDIT_ACTION_LABELS[action] ?? AUDIT_ACTION_LABELS[action.toUpperCase()] ?? `Hetsika voaforona (${action})`;
}

export function entityLabel(entityType: string): string {
  return ENTITY_LABELS[entityType] ?? ENTITY_LABELS[entityType.toUpperCase()] ?? "Entita";
}

export function paymentMethodLabel(method: string): string {
  return PAYMENT_METHOD_LABELS[method] ?? method;
}

export function paymentStatusLabel(status: string): string {
  return PAYMENT_STATUS_LABELS[status] ?? status;
}

export function roleLabel(role: string): string {
  return ROLE_LABELS[role] ?? role;
}

export function accountStatusLabel(status: string): string {
  return ACCOUNT_STATUS_LABELS[status] ?? status;
}

export function planCodeLabel(code: string): string {
  return PLAN_CODE_LABELS[code] ?? code;
}

export function subscriptionStatusLabel(status: string): string {
  return SUBSCRIPTION_STATUS_LABELS[status] ?? status;
}

export function waterPointStatusLabel(status: string): string {
  return WATER_POINT_STATUS_LABELS[status] ?? status;
}

export function queueStatusLabel(status: string): string {
  return QUEUE_STATUS_LABELS[status] ?? status;
}

export function waterPointKindLabel(kind: string): string {
  return WATER_POINT_KIND_LABELS[kind] ?? kind;
}

export function maskPhone(phone: string | null | undefined): string {
  if (!phone) return "Tsy voasokajy";
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 4) return "•••";
  return `${digits.slice(0, 3)} ••• ${digits.slice(-2)}`;
}