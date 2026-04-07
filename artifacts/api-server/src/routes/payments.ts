import { Router, type IRouter } from "express";
import { db, usersTable, paymentsTable, appointmentsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { CreatePaymentBody } from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";
import { createAuditLog } from "../lib/audit";

const router: IRouter = Router();

router.get("/payments", requireAuth, async (req, res): Promise<void> => {
  const { patientId, status, page = "1", limit = "20" } = req.query as Record<string, string>;
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;

  const effectivePatientId = req.user!.role === "patient" ? req.user!.id : patientId ? parseInt(patientId, 10) : undefined;

  const rows = await db.select().from(paymentsTable)
    .where(effectivePatientId ? eq(paymentsTable.patientId, effectivePatientId) : undefined)
    .orderBy(desc(paymentsTable.createdAt))
    .limit(limitNum)
    .offset(offset);

  const enriched = await Promise.all(rows.map(async (p) => {
    const [patient] = await db.select().from(usersTable).where(eq(usersTable.id, p.patientId));
    return { ...p, patientName: patient?.fullName ?? "" };
  }));

  res.json({ payments: enriched, total: enriched.length, page: pageNum, limit: limitNum });
});

router.post("/payments", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreatePaymentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation error", message: parsed.error.message });
    return;
  }

  const patientId = req.user!.role === "patient" ? req.user!.id : req.user!.id;

  const [payment] = await db.insert(paymentsTable).values({
    appointmentId: parsed.data.appointmentId,
    patientId,
    amount: parsed.data.amount,
    currency: "VND",
    status: "pending",
    method: parsed.data.method,
  }).returning();

  await createAuditLog(req, "create", "payments", payment.id, `Amount: ${payment.amount} VND`);

  const [patient] = await db.select().from(usersTable).where(eq(usersTable.id, patientId));
  res.status(201).json({ ...payment, patientName: patient?.fullName ?? "" });
});

router.get("/payments/:id", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [payment] = await db.select().from(paymentsTable).where(eq(paymentsTable.id, id));
  if (!payment) { res.status(404).json({ error: "Payment not found" }); return; }

  if (req.user!.role === "patient" && req.user!.id !== payment.patientId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const [patient] = await db.select().from(usersTable).where(eq(usersTable.id, payment.patientId));
  res.json({ ...payment, patientName: patient?.fullName ?? "" });
});

router.post("/payments/:id/confirm", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [payment] = await db.update(paymentsTable).set({
    status: "completed",
    paidAt: new Date(),
    transactionId: `TXN-${Date.now()}`,
  }).where(eq(paymentsTable.id, id)).returning();

  if (!payment) { res.status(404).json({ error: "Payment not found" }); return; }

  // Update appointment payment status
  await db.update(appointmentsTable)
    .set({ paymentStatus: "paid" })
    .where(eq(appointmentsTable.id, payment.appointmentId));

  await createAuditLog(req, "confirm", "payments", id, `Payment confirmed: ${payment.amount} VND`);

  const [patient] = await db.select().from(usersTable).where(eq(usersTable.id, payment.patientId));
  res.json({ ...payment, patientName: patient?.fullName ?? "" });
});

export default router;
