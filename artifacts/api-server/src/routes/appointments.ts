import { Router, type IRouter } from "express";
import { db, usersTable, appointmentsTable } from "@workspace/db";
import { eq, and, gte, lte, desc } from "drizzle-orm";
import { CreateAppointmentBody, UpdateAppointmentBody } from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";
import { createAuditLog } from "../lib/audit";

const router: IRouter = Router();

router.get("/appointments", requireAuth, async (req, res): Promise<void> => {
  const { status, patientId, doctorId, dateFrom, dateTo, page = "1", limit = "20" } = req.query as Record<string, string>;
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;

  const rows = await db
    .select({
      id: appointmentsTable.id,
      patientId: appointmentsTable.patientId,
      patientName: usersTable.fullName,
      doctorId: appointmentsTable.doctorId,
      appointmentDate: appointmentsTable.appointmentDate,
      type: appointmentsTable.type,
      status: appointmentsTable.status,
      notes: appointmentsTable.notes,
      paymentStatus: appointmentsTable.paymentStatus,
      createdAt: appointmentsTable.createdAt,
    })
    .from(appointmentsTable)
    .leftJoin(usersTable, eq(appointmentsTable.patientId, usersTable.id))
    .where(
      req.user!.role === "patient"
        ? eq(appointmentsTable.patientId, req.user!.id)
        : req.user!.role === "doctor"
        ? eq(appointmentsTable.doctorId, req.user!.id)
        : undefined
    )
    .orderBy(desc(appointmentsTable.appointmentDate))
    .limit(limitNum)
    .offset(offset);

  const total = rows.length;
  res.json({ appointments: rows.map(r => ({ ...r, doctorName: null })), total, page: pageNum, limit: limitNum });
});

router.post("/appointments", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateAppointmentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation error", message: parsed.error.message });
    return;
  }

  const patientId = req.user!.id;
  const [appt] = await db.insert(appointmentsTable).values({
    patientId,
    doctorId: parsed.data.doctorId ?? null,
    appointmentDate: new Date(parsed.data.appointmentDate),
    type: parsed.data.type,
    status: "pending",
    notes: parsed.data.notes ?? null,
    paymentStatus: "unpaid",
  }).returning();

  await createAuditLog(req, "create", "appointments", appt.id, `New appointment: ${appt.type}`);

  const [patient] = await db.select().from(usersTable).where(eq(usersTable.id, patientId));
  res.status(201).json({ ...appt, patientName: patient?.fullName ?? "", doctorName: null });
});

router.get("/appointments/:id", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [appt] = await db.select().from(appointmentsTable).where(eq(appointmentsTable.id, id));
  if (!appt) { res.status(404).json({ error: "Appointment not found" }); return; }

  if (req.user!.role === "patient" && req.user!.id !== appt.patientId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const [patient] = await db.select().from(usersTable).where(eq(usersTable.id, appt.patientId));
  res.json({ ...appt, patientName: patient?.fullName ?? "", doctorName: null });
});

router.put("/appointments/:id", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const parsed = UpdateAppointmentBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [existing] = await db.select().from(appointmentsTable).where(eq(appointmentsTable.id, id));
  if (!existing) { res.status(404).json({ error: "Appointment not found" }); return; }

  if (req.user!.role === "patient" && req.user!.id !== existing.patientId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const updateData: Record<string, unknown> = {};
  if (parsed.data.appointmentDate) updateData.appointmentDate = new Date(parsed.data.appointmentDate);
  if (parsed.data.status) updateData.status = parsed.data.status;
  if (parsed.data.notes !== undefined) updateData.notes = parsed.data.notes;
  if (parsed.data.doctorId !== undefined) updateData.doctorId = parsed.data.doctorId;

  const [appt] = await db.update(appointmentsTable).set(updateData).where(eq(appointmentsTable.id, id)).returning();
  await createAuditLog(req, "update", "appointments", id);

  const [patient] = await db.select().from(usersTable).where(eq(usersTable.id, appt.patientId));
  res.json({ ...appt, patientName: patient?.fullName ?? "", doctorName: null });
});

router.delete("/appointments/:id", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [existing] = await db.select().from(appointmentsTable).where(eq(appointmentsTable.id, id));
  if (!existing) { res.status(404).json({ error: "Appointment not found" }); return; }

  if (req.user!.role === "patient" && req.user!.id !== existing.patientId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  await db.update(appointmentsTable).set({ status: "cancelled" }).where(eq(appointmentsTable.id, id));
  await createAuditLog(req, "cancel", "appointments", id);
  res.json({ success: true, message: "Appointment cancelled" });
});

export default router;
