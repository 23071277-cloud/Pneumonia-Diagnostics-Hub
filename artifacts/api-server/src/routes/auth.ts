import { Router, type IRouter } from "express";
import bcrypt from "bcryptjs";
import { db, usersTable, patientsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { RegisterPatientBody, LoginBody } from "@workspace/api-zod";
import { signToken, requireAuth } from "../lib/auth";
import { createAuditLog } from "../lib/audit";

const router: IRouter = Router();

router.post("/auth/register", async (req, res): Promise<void> => {
  const parsed = RegisterPatientBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation error", message: parsed.error.message });
    return;
  }

  const { email, password, fullName, phone, dateOfBirth, gender, address } = parsed.data;

  const [existing] = await db.select().from(usersTable).where(eq(usersTable.email, email));
  if (existing) {
    res.status(409).json({ error: "Conflict", message: "Email already registered" });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const [user] = await db.insert(usersTable).values({
    email,
    passwordHash,
    fullName,
    phone: phone ?? null,
    role: "patient",
    isActive: true,
  }).returning();

  await db.insert(patientsTable).values({
    userId: user.id,
    dateOfBirth: dateOfBirth ?? null,
    gender: gender ?? null,
    address: address ?? null,
  });

  const token = signToken({ id: user.id, email: user.email, fullName: user.fullName, role: user.role });

  await createAuditLog(req, "register", "users", user.id, `Patient registered: ${email}`);

  res.status(201).json({
    user: { id: user.id, email: user.email, fullName: user.fullName, role: user.role, phone: user.phone, avatarUrl: user.avatarUrl, isActive: user.isActive, createdAt: user.createdAt },
    token,
  });
});

router.post("/auth/login", async (req, res): Promise<void> => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation error", message: parsed.error.message });
    return;
  }

  const { email, password } = parsed.data;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email));

  if (!user || !user.isActive) {
    res.status(401).json({ error: "Unauthorized", message: "Invalid credentials" });
    return;
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Unauthorized", message: "Invalid credentials" });
    return;
  }

  const token = signToken({ id: user.id, email: user.email, fullName: user.fullName, role: user.role });
  await createAuditLog(req, "login", "auth", user.id, `User logged in: ${email}`);

  res.json({
    user: { id: user.id, email: user.email, fullName: user.fullName, role: user.role, phone: user.phone, avatarUrl: user.avatarUrl, isActive: user.isActive, createdAt: user.createdAt },
    token,
  });
});

router.post("/auth/logout", requireAuth, async (req, res): Promise<void> => {
  await createAuditLog(req, "logout", "auth", req.user!.id);
  res.json({ success: true, message: "Logged out" });
});

router.get("/auth/me", requireAuth, async (req, res): Promise<void> => {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.user!.id));
  if (!user) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json({ id: user.id, email: user.email, fullName: user.fullName, role: user.role, phone: user.phone, avatarUrl: user.avatarUrl, isActive: user.isActive, createdAt: user.createdAt });
});

export default router;
