import { Router, type IRouter } from "express";
import { db, usersTable, prescriptionsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { CreatePrescriptionBody } from "@workspace/api-zod";
import { requireAuth, requireRole } from "../lib/auth";
import { createAuditLog } from "../lib/audit";

const router: IRouter = Router();

router.get("/prescriptions", requireAuth, async (req, res): Promise<void> => {
  const { patientId, page = "1", limit = "20" } = req.query as Record<string, string>;
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;

  const effectivePatientId = req.user!.role === "patient" ? req.user!.id : patientId ? parseInt(patientId, 10) : undefined;

  const rows = await db.select().from(prescriptionsTable)
    .where(effectivePatientId ? eq(prescriptionsTable.patientId, effectivePatientId) : undefined)
    .orderBy(desc(prescriptionsTable.createdAt))
    .limit(limitNum)
    .offset(offset);

  const enriched = await Promise.all(rows.map(async (r) => {
    const [patient] = await db.select().from(usersTable).where(eq(usersTable.id, r.patientId));
    const [doctor] = await db.select().from(usersTable).where(eq(usersTable.id, r.doctorId));
    return { ...r, patientName: patient?.fullName ?? "", doctorName: doctor?.fullName ?? "" };
  }));

  res.json({ prescriptions: enriched, total: enriched.length, page: pageNum, limit: limitNum });
});

router.post("/prescriptions", requireAuth, requireRole("admin", "doctor"), async (req, res): Promise<void> => {
  const parsed = CreatePrescriptionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation error", message: parsed.error.message });
    return;
  }

  const [prescription] = await db.insert(prescriptionsTable).values({
    patientId: parsed.data.patientId,
    doctorId: req.user!.id,
    medicalRecordId: parsed.data.medicalRecordId ?? null,
    medications: parsed.data.medications,
    instructions: parsed.data.instructions ?? null,
    validUntil: parsed.data.validUntil ?? null,
  }).returning();

  await createAuditLog(req, "create", "prescriptions", prescription.id);

  const [patient] = await db.select().from(usersTable).where(eq(usersTable.id, parsed.data.patientId));
  res.status(201).json({ ...prescription, patientName: patient?.fullName ?? "", doctorName: req.user!.fullName });
});

router.get("/prescriptions/:id", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [prescription] = await db.select().from(prescriptionsTable).where(eq(prescriptionsTable.id, id));
  if (!prescription) { res.status(404).json({ error: "Prescription not found" }); return; }

  if (req.user!.role === "patient" && req.user!.id !== prescription.patientId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const [patient] = await db.select().from(usersTable).where(eq(usersTable.id, prescription.patientId));
  const [doctor] = await db.select().from(usersTable).where(eq(usersTable.id, prescription.doctorId));
  res.json({ ...prescription, patientName: patient?.fullName ?? "", doctorName: doctor?.fullName ?? "" });
});

export default router;
