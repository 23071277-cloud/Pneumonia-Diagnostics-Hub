import { Router, type IRouter } from "express";
import { db, usersTable, patientsTable, medicalRecordsTable } from "@workspace/db";
import { eq, ilike, or, and } from "drizzle-orm";
import { UpdatePatientBody } from "@workspace/api-zod";
import { requireAuth, requireRole } from "../lib/auth";

const router: IRouter = Router();

router.get("/patients", requireAuth, requireRole("admin", "doctor"), async (req, res): Promise<void> => {
  const { search, page = "1", limit = "20" } = req.query as Record<string, string>;
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;

  const patientUsers = await db
    .select({
      id: patientsTable.id,
      userId: patientsTable.userId,
      fullName: usersTable.fullName,
      email: usersTable.email,
      phone: usersTable.phone,
      dateOfBirth: patientsTable.dateOfBirth,
      gender: patientsTable.gender,
      address: patientsTable.address,
      bloodType: patientsTable.bloodType,
      allergies: patientsTable.allergies,
      medicalHistory: patientsTable.medicalHistory,
      createdAt: patientsTable.createdAt,
    })
    .from(patientsTable)
    .innerJoin(usersTable, eq(patientsTable.userId, usersTable.id))
    .where(search ? or(ilike(usersTable.fullName, `%${search}%`), ilike(usersTable.email, `%${search}%`)) : undefined)
    .limit(limitNum)
    .offset(offset);

  const total = patientUsers.length;

  res.json({ patients: patientUsers, total, page: pageNum, limit: limitNum });
});

router.get("/patients/:id", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [patient] = await db
    .select({
      id: patientsTable.id,
      userId: patientsTable.userId,
      fullName: usersTable.fullName,
      email: usersTable.email,
      phone: usersTable.phone,
      dateOfBirth: patientsTable.dateOfBirth,
      gender: patientsTable.gender,
      address: patientsTable.address,
      bloodType: patientsTable.bloodType,
      allergies: patientsTable.allergies,
      medicalHistory: patientsTable.medicalHistory,
      createdAt: patientsTable.createdAt,
    })
    .from(patientsTable)
    .innerJoin(usersTable, eq(patientsTable.userId, usersTable.id))
    .where(eq(patientsTable.id, id));

  if (!patient) { res.status(404).json({ error: "Patient not found" }); return; }

  if (req.user!.role === "patient" && req.user!.id !== patient.userId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  res.json(patient);
});

router.put("/patients/:id", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const parsed = UpdatePatientBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [existingPatient] = await db.select().from(patientsTable).where(eq(patientsTable.id, id));
  if (!existingPatient) { res.status(404).json({ error: "Patient not found" }); return; }

  if (req.user!.role === "patient" && req.user!.id !== existingPatient.userId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const [updated] = await db.update(patientsTable).set(parsed.data).where(eq(patientsTable.id, id)).returning();

  const [patient] = await db
    .select({
      id: patientsTable.id,
      userId: patientsTable.userId,
      fullName: usersTable.fullName,
      email: usersTable.email,
      phone: usersTable.phone,
      dateOfBirth: patientsTable.dateOfBirth,
      gender: patientsTable.gender,
      address: patientsTable.address,
      bloodType: patientsTable.bloodType,
      allergies: patientsTable.allergies,
      medicalHistory: patientsTable.medicalHistory,
      createdAt: patientsTable.createdAt,
    })
    .from(patientsTable)
    .innerJoin(usersTable, eq(patientsTable.userId, usersTable.id))
    .where(eq(patientsTable.id, id));

  res.json(patient);
});

router.get("/patients/:id/medical-records", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [patient] = await db.select().from(patientsTable).where(eq(patientsTable.id, id));
  if (!patient) { res.status(404).json({ error: "Patient not found" }); return; }

  if (req.user!.role === "patient" && req.user!.id !== patient.userId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const records = await db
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
    .where(eq(medicalRecordsTable.patientId, patient.userId));

  res.json(records);
});

export default router;
