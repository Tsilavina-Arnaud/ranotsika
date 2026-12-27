export type NotificationPayload = {
  id: string;
  userId: string;
  type: string;
  titleMg: string;
  messageMg: string;
  isRead: boolean;
  metadata?: unknown;
  createdAt: string;
};

export type MessagePayload = {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  body: string;
  clientNonce: string | null;
  deliveredAt: string | null;
  createdAt: string;
  reads?: { userId: string; readAt: string }[];
};

export type ConversationSummary = {
  id: string;
  type: string;
  titleMg: string | null;
  waterPointId: string | null;
  lastMessageAt: string | null;
  lastMessagePreview: string | null;
  unreadCount: number;
  participants: { id: string; fullName: string; role: string; online: boolean; lastSeenAt: string | null }[];
};

export type RecipientPayload = {
  id: string;
  fullName: string;
  phone: string;
  role: string;
  online: boolean;
  lastSeenAt: string | null;
};

export type RealtimeCounts = {
  unreadNotifications: number;
  unreadMessages: number;
};

export type SocketEventMap = {
  "notification:new": NotificationPayload;
  "notification:count": { unreadNotifications: number; unreadMessages?: number };
  "notification:read": { ids: string[] };
  "notification:read-all": { readAt: string };
  "message:send": { conversationId: string; body: string; clientNonce?: string };
  "message:new": MessagePayload;
  "message:delivered": { conversationId: string; messageIds: string[]; deliveredAt: string };
  "message:read": { conversationId: string; messageIds: string[]; readAt: string; userId: string };
  "message:typing": { conversationId: string; userId: string; fullName: string };
  "message:stop-typing": { conversationId: string; userId: string };
  "presence:online": { userId: string };
  "presence:offline": { userId: string; lastSeenAt: string };
  "presence:update": { userId: string; online: boolean; lastSeenAt: string | null };
  "conversation:new": { conversationId: string };
  "conversation:updated": ConversationSummary;
  "queue:updated": { waterPointId: string; type: string; payload?: unknown; at: number };
};

export type RealtimeEventName = keyof SocketEventMap;

export type OutboundRealtimeEvent<K extends RealtimeEventName = RealtimeEventName> = {
  event: K;
  room: string | string[];
  data: SocketEventMap[K];
};

export const REALTIME_CHANNEL = "ranotsika:rt:out";

export function userRoom(userId: string) {
  return `user:${userId}`;
}

export function managerRoom(managerId: string) {
  return `manager:${managerId}`;
}

export function waterPointRoom(waterPointId: string) {
  return `waterpoint:${waterPointId}`;
}

export function conversationRoom(conversationId: string) {
  return `conversation:${conversationId}`;
}

export function adminsRoom() {
  return "admins";
}

export function baseRoomsForSession(session: { id: string; role: string }) {
  const rooms = [userRoom(session.id)];
  if (session.role === "MANAGER") rooms.push(managerRoom(session.id));
  if (session.role === "SUPER_ADMIN") rooms.push(adminsRoom());
  return rooms;
}
