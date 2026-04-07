import { Router, type IRouter } from "express";
import { db, usersTable, medicalRecordsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { CreateMedicalRecordBody, UpdateMedicalRecordBody } from "@workspace/api-zod";
import { requireAuth, requireRole } from "../lib/auth";
import { createAuditLog } from "../lib/audit";

const router: IRouter = Router();

router.get("/medical-records", requireAuth, async (req, res): Promise<void> => {
  const { patientId, page = "1", limit = "20" } = req.query as Record<string, string>;
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;

  const effectivePatientId = req.user!.role === "patient" ? req.user!.id : patientId ? parseInt(patientId, 10) : undefined;

  const rows = await db
    .select({
      id: medicalRecordsTable.id,
      patientId: medicalRecordsTable.patientId,
      patientName: usersTable.fullName,
      doctorId: medicalRecordsTable.doctorId,
      doctorName: usersTable.fullName,
      appointmentId: medicalRecordsTable.appointmentId,
      diagnosis: medicalRecordsTable.diagnosis,
      treatment: medicalRecordsTable.treatment,
      notes: medicalRecordsTable.notes,
      xrayResultId: medicalRecordsTable.xrayResultId,
      createdAt: medicalRecordsTable.createdAt,
    })
    .from(medicalRecordsTable)
    .leftJoin(usersTable, eq(medicalRecordsTable.patientId, usersTable.id))
    .where(effectivePatientId ? eq(medicalRecordsTable.patientId, effectivePatientId) : undefined)
    .orderBy(desc(medicalRecordsTable.createdAt))
    .limit(limitNum)
    .offset(offset);

  res.json({ records: rows, total: rows.length, page: pageNum, limit: limitNum });
});

router.post("/medical-records", requireAuth, requireRole("admin", "doctor"), async (req, res): Promise<void> => {
  const parsed = CreateMedicalRecordBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation error", message: parsed.error.message });
    return;
  }

  const [record] = await db.insert(medicalRecordsTable).values({
    patientId: parsed.data.patientId,
    doctorId: req.user!.id,
    appointmentId: parsed.data.appointmentId ?? null,
    diagnosis: parsed.data.diagnosis ?? null,
    treatment: parsed.data.treatment ?? null,
    notes: parsed.data.notes ?? null,
    xrayResultId: parsed.data.xrayResultId ?? null,
  }).returning();

  await createAuditLog(req, "create", "medical_records", record.id);

  const [patient] = await db.select().from(usersTable).where(eq(usersTable.id, parsed.data.patientId));
  res.status(201).json({ ...record, patientName: patient?.fullName ?? "", doctorName: req.user!.fullName });
});

router.get("/medical-records/:id", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [record] = await db.select().from(medicalRecordsTable).where(eq(medicalRecordsTable.id, id));
  if (!record) { res.status(404).json({ error: "Record not found" }); return; }

  if (req.user!.role === "patient" && req.user!.id !== record.patientId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const [patient] = await db.select().from(usersTable).where(eq(usersTable.id, record.patientId));
  res.json({ ...record, patientName: patient?.fullName ?? "", doctorName: null });
});

router.put("/medical-records/:id", requireAuth, requireRole("admin", "doctor"), async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const parsed = UpdateMedicalRecordBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [record] = await db.update(medicalRecordsTable).set(parsed.data).where(eq(medicalRecordsTable.id, id)).returning();
  if (!record) { res.status(404).json({ error: "Record not found" }); return; }

  await createAuditLog(req, "update", "medical_records", id);
  const [patient] = await db.select().from(usersTable).where(eq(usersTable.id, record.patientId));
  res.json({ ...record, patientName: patient?.fullName ?? "", doctorName: null });
});

export default router;
