import { Router, type IRouter } from "express";
import { db, auditLogsTable } from "@workspace/db";
import { eq, gte, lte, and, desc } from "drizzle-orm";
import { requireAuth, requireRole } from "../lib/auth";

const router: IRouter = Router();

router.get("/audit-logs", requireAuth, requireRole("admin"), async (req, res): Promise<void> => {
  const { userId, action, dateFrom, dateTo, page = "1", limit = "50" } = req.query as Record<string, string>;
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;

  const conditions = [];
  if (userId) conditions.push(eq(auditLogsTable.userId, parseInt(userId, 10)));
  if (action) conditions.push(eq(auditLogsTable.action, action));
  if (dateFrom) conditions.push(gte(auditLogsTable.createdAt, new Date(dateFrom)));
  if (dateTo) conditions.push(lte(auditLogsTable.createdAt, new Date(dateTo)));

  const rows = await db.select().from(auditLogsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(auditLogsTable.createdAt))
    .limit(limitNum)
    .offset(offset);

  const [{ count }] = await db.select({ count: db.$count(auditLogsTable) }).from(auditLogsTable);

  res.json({ logs: rows, total: Number(count), page: pageNum, limit: limitNum });
});

export default router;
