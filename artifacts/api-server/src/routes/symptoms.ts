import { Router, type IRouter } from "express";
import { db, symptomsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { SubmitSymptomsBody } from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";

const router: IRouter = Router();

router.get("/symptoms", requireAuth, async (req, res): Promise<void> => {
  const { patientId, appointmentId } = req.query as Record<string, string>;

  const effectivePatientId = req.user!.role === "patient" ? req.user!.id : patientId ? parseInt(patientId, 10) : undefined;

  const rows = await db.select().from(symptomsTable)
    .where(effectivePatientId ? eq(symptomsTable.patientId, effectivePatientId) : undefined);

  res.json(rows);
});

router.post("/symptoms", requireAuth, async (req, res): Promise<void> => {
  const parsed = SubmitSymptomsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation error", message: parsed.error.message });
    return;
  }

  const patientId = req.user!.role === "patient" ? req.user!.id : req.user!.id;

  const [symptom] = await db.insert(symptomsTable).values({
    patientId,
    appointmentId: parsed.data.appointmentId ?? null,
    symptoms: parsed.data.symptoms,
    severity: parsed.data.severity,
    duration: parsed.data.duration ?? null,
    additionalNotes: parsed.data.additionalNotes ?? null,
  }).returning();

  res.status(201).json(symptom);
});

export default router;
