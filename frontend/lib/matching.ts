import type { ChatUser } from "@/lib/chat";

export interface MatchRequest {
  _id: string;
  requester: ChatUser;
  mentor: ChatUser;
  subject: { _id: string; name: string };
  status: "pending" | "accepted" | "declined";
  message?: string;
  createdAt: string;
}
