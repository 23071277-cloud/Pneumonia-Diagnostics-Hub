import { Router, type IRouter } from "express";
import { db, usersTable, messagesTable } from "@workspace/db";
import { eq, or, and, desc } from "drizzle-orm";
import { SendMessageBody } from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";

const router: IRouter = Router();

router.get("/messages", requireAuth, async (req, res): Promise<void> => {
  const { conversationWith, page = "1", limit = "50" } = req.query as Record<string, string>;
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;
  const myId = req.user!.id;

  const withId = conversationWith ? parseInt(conversationWith, 10) : undefined;

  const rows = await db.select().from(messagesTable)
    .where(withId
      ? or(
          and(eq(messagesTable.senderId, myId), eq(messagesTable.receiverId, withId)),
          and(eq(messagesTable.senderId, withId), eq(messagesTable.receiverId, myId))
        )
      : or(eq(messagesTable.senderId, myId), eq(messagesTable.receiverId, myId))
    )
    .orderBy(desc(messagesTable.createdAt))
    .limit(limitNum)
    .offset(offset);

  const enriched = await Promise.all(rows.map(async (m) => {
    const [sender] = await db.select().from(usersTable).where(eq(usersTable.id, m.senderId));
    const [receiver] = await db.select().from(usersTable).where(eq(usersTable.id, m.receiverId));
    return {
      ...m,
      senderName: sender?.fullName ?? "",
      senderRole: sender?.role ?? "",
      receiverName: receiver?.fullName ?? "",
    };
  }));

  res.json({ messages: enriched.reverse(), total: enriched.length, page: pageNum, limit: limitNum });
});

router.post("/messages", requireAuth, async (req, res): Promise<void> => {
  const parsed = SendMessageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation error", message: parsed.error.message });
    return;
  }

  const [message] = await db.insert(messagesTable).values({
    senderId: req.user!.id,
    receiverId: parsed.data.receiverId,
    content: parsed.data.content,
    isRead: false,
  }).returning();

  const [receiver] = await db.select().from(usersTable).where(eq(usersTable.id, parsed.data.receiverId));
  res.status(201).json({
    ...message,
    senderName: req.user!.fullName,
    senderRole: req.user!.role,
    receiverName: receiver?.fullName ?? "",
  });
});

router.get("/messages/conversations", requireAuth, async (req, res): Promise<void> => {
  const myId = req.user!.id;

  const sentMessages = await db.select().from(messagesTable)
    .where(eq(messagesTable.senderId, myId))
    .orderBy(desc(messagesTable.createdAt));

  const receivedMessages = await db.select().from(messagesTable)
    .where(eq(messagesTable.receiverId, myId))
    .orderBy(desc(messagesTable.createdAt));

  const conversationMap = new Map<number, { lastMessage: string; lastMessageAt: Date; unreadCount: number }>();

  for (const msg of [...sentMessages, ...receivedMessages]) {
    const otherId = msg.senderId === myId ? msg.receiverId : msg.senderId;
    const existing = conversationMap.get(otherId);
    if (!existing || msg.createdAt > existing.lastMessageAt) {
      const unread = receivedMessages.filter(m => m.senderId === otherId && !m.isRead).length;
      conversationMap.set(otherId, {
        lastMessage: msg.content,
        lastMessageAt: msg.createdAt,
        unreadCount: unread,
      });
    }
  }

  const conversations = await Promise.all(
    Array.from(conversationMap.entries()).map(async ([userId, data]) => {
      const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
      return {
        userId,
        userName: user?.fullName ?? "Unknown",
        userRole: user?.role ?? "patient",
        lastMessage: data.lastMessage,
        lastMessageAt: data.lastMessageAt,
        unreadCount: data.unreadCount,
      };
    })
  );

  conversations.sort((a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime());
  res.json(conversations);
});

export default router;
