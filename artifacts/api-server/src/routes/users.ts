import { Router, type IRouter } from "express";
import bcrypt from "bcryptjs";
import { db, usersTable } from "@workspace/db";
import { eq, ilike, and, or } from "drizzle-orm";
import { CreateUserBody, UpdateUserBody } from "@workspace/api-zod";
import { requireAuth, requireRole } from "../lib/auth";
import { createAuditLog } from "../lib/audit";

const router: IRouter = Router();

router.get("/users", requireAuth, requireRole("admin"), async (req, res): Promise<void> => {
  const { role, search, page = "1", limit = "20" } = req.query as Record<string, string>;
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;

  let query = db.select().from(usersTable);
  const conditions = [];
  if (role) conditions.push(eq(usersTable.role, role as "admin" | "doctor" | "patient"));
  if (search) conditions.push(or(ilike(usersTable.fullName, `%${search}%`), ilike(usersTable.email, `%${search}%`)));

  const users = await (conditions.length > 0
    ? db.select().from(usersTable).where(and(...conditions)).limit(limitNum).offset(offset)
    : db.select().from(usersTable).limit(limitNum).offset(offset));

  const total = await db.$count(usersTable);

  res.json({
    users: users.map(u => ({ id: u.id, email: u.email, fullName: u.fullName, role: u.role, phone: u.phone, avatarUrl: u.avatarUrl, isActive: u.isActive, createdAt: u.createdAt })),
    total,
    page: pageNum,
    limit: limitNum,
  });
});

router.post("/users", requireAuth, requireRole("admin"), async (req, res): Promise<void> => {
  const parsed = CreateUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation error", message: parsed.error.message });
    return;
  }

  const { email, password, fullName, role, phone, specialization } = parsed.data;
  const [existing] = await db.select().from(usersTable).where(eq(usersTable.email, email));
  if (existing) {
    res.status(409).json({ error: "Conflict", message: "Email already exists" });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const [user] = await db.insert(usersTable).values({
    email,
    passwordHash,
    fullName,
    role: role as "admin" | "doctor",
    phone: phone ?? null,
    specialization: specialization ?? null,
    isActive: true,
  }).returning();

  await createAuditLog(req, "create", "users", user.id, `Created ${role}: ${email}`);
  res.status(201).json({ id: user.id, email: user.email, fullName: user.fullName, role: user.role, phone: user.phone, avatarUrl: user.avatarUrl, isActive: user.isActive, createdAt: user.createdAt });
});

router.get("/users/:id", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  if (req.user!.role !== "admin" && req.user!.id !== id) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, id));
  if (!user) { res.status(404).json({ error: "User not found" }); return; }

  res.json({ id: user.id, email: user.email, fullName: user.fullName, role: user.role, phone: user.phone, avatarUrl: user.avatarUrl, isActive: user.isActive, createdAt: user.createdAt });
});

router.put("/users/:id", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  if (req.user!.role !== "admin" && req.user!.id !== id) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const parsed = UpdateUserBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [user] = await db.update(usersTable).set(parsed.data).where(eq(usersTable.id, id)).returning();
  if (!user) { res.status(404).json({ error: "User not found" }); return; }

  await createAuditLog(req, "update", "users", id);
  res.json({ id: user.id, email: user.email, fullName: user.fullName, role: user.role, phone: user.phone, avatarUrl: user.avatarUrl, isActive: user.isActive, createdAt: user.createdAt });
});

router.delete("/users/:id", requireAuth, requireRole("admin"), async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [user] = await db.update(usersTable).set({ isActive: false }).where(eq(usersTable.id, id)).returning();
  if (!user) { res.status(404).json({ error: "User not found" }); return; }

  await createAuditLog(req, "delete", "users", id, `Deactivated user: ${user.email}`);
  res.json({ success: true, message: "User deactivated" });
});

export default router;
