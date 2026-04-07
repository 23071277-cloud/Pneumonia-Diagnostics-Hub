import { Router, type IRouter } from "express";
import { db, usersTable, xrayResultsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { AnalyzeXrayBody } from "@workspace/api-zod";
import { requireAuth, requireRole } from "../lib/auth";
import { createAuditLog } from "../lib/audit";

const router: IRouter = Router();

// Simulate AI analysis of X-ray image
function simulateAiAnalysis(imageBase64: string): { prediction: "normal" | "pneumonia_bacterial" | "pneumonia_viral" | "uncertain"; confidenceScore: number; findings: string; recommendation: string } {
  const hash = imageBase64.length % 4;
  const predictions = [
    { prediction: "normal" as const, confidenceScore: 0.92 + Math.random() * 0.07, findings: "Phổi bình thường, không có dấu hiệu viêm nhiễm. Cấu trúc phổi rõ ràng, không có bóng mờ bất thường.", recommendation: "Không cần điều trị đặc biệt. Duy trì lối sống lành mạnh và tái khám định kỳ." },
    { prediction: "pneumonia_bacterial" as const, confidenceScore: 0.85 + Math.random() * 0.12, findings: "Phát hiện vùng đông đặc khu trú ở thùy dưới phổi phải. Các dấu hiệu phù hợp với viêm phổi do vi khuẩn.", recommendation: "Cần điều trị kháng sinh ngay. Đề nghị xét nghiệm đờm và máu để xác định loại vi khuẩn." },
    { prediction: "pneumonia_viral" as const, confidenceScore: 0.78 + Math.random() * 0.15, findings: "Hình ảnh mờ lan tỏa hai bên phổi theo kiểu kính mờ. Dấu hiệu phù hợp với viêm phổi do virus.", recommendation: "Điều trị hỗ trợ và theo dõi. Xem xét dùng thuốc kháng virus nếu nghi ngờ COVID-19 hoặc cúm." },
    { prediction: "uncertain" as const, confidenceScore: 0.55 + Math.random() * 0.2, findings: "Hình ảnh chụp X-quang có một số bất thường nhưng không đủ rõ ràng để phân loại chính xác.", recommendation: "Cần chụp CT ngực để đánh giá chi tiết hơn. Tái khám sau 3-5 ngày." },
  ];
  return predictions[hash];
}

router.post("/xray/analyze", requireAuth, requireRole("admin", "doctor"), async (req, res): Promise<void> => {
  const parsed = AnalyzeXrayBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation error", message: parsed.error.message });
    return;
  }

  const { imageBase64, patientId, notes } = parsed.data;

  // Simulate AI analysis
  const analysis = simulateAiAnalysis(imageBase64);

  // Store image as data URL or placeholder
  const imageUrl = `data:image/jpeg;base64,${imageBase64.substring(0, 50)}...`;

  const [result] = await db.insert(xrayResultsTable).values({
    patientId,
    imageUrl,
    prediction: analysis.prediction,
    confidenceScore: parseFloat(analysis.confidenceScore.toFixed(4)),
    findings: analysis.findings,
    recommendation: analysis.recommendation,
    analyzedBy: "AI System v2.1",
    reviewedByDoctorId: req.user!.id,
    doctorNotes: notes ?? null,
  }).returning();

  await createAuditLog(req, "xray_analysis", "xray_results", result.id, `Patient: ${patientId}, Prediction: ${analysis.prediction}`);

  const [patient] = await db.select().from(usersTable).where(eq(usersTable.id, patientId));
  res.json({ ...result, patientName: patient?.fullName ?? null });
});

router.get("/xray/results", requireAuth, async (req, res): Promise<void> => {
  const { patientId, page = "1", limit = "20" } = req.query as Record<string, string>;
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;

  const effectivePatientId = req.user!.role === "patient" ? req.user!.id : patientId ? parseInt(patientId, 10) : undefined;

  const rows = await db
    .select({
      id: xrayResultsTable.id,
      patientId: xrayResultsTable.patientId,
      patientName: usersTable.fullName,
      imageUrl: xrayResultsTable.imageUrl,
      prediction: xrayResultsTable.prediction,
      confidenceScore: xrayResultsTable.confidenceScore,
      findings: xrayResultsTable.findings,
      recommendation: xrayResultsTable.recommendation,
      analyzedBy: xrayResultsTable.analyzedBy,
      reviewedByDoctorId: xrayResultsTable.reviewedByDoctorId,
      doctorNotes: xrayResultsTable.doctorNotes,
      createdAt: xrayResultsTable.createdAt,
    })
    .from(xrayResultsTable)
    .leftJoin(usersTable, eq(xrayResultsTable.patientId, usersTable.id))
    .where(effectivePatientId ? eq(xrayResultsTable.patientId, effectivePatientId) : undefined)
    .orderBy(desc(xrayResultsTable.createdAt))
    .limit(limitNum)
    .offset(offset);

  res.json({ results: rows, total: rows.length, page: pageNum, limit: limitNum });
});

router.get("/xray/results/:id", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [result] = await db.select().from(xrayResultsTable).where(eq(xrayResultsTable.id, id));
  if (!result) { res.status(404).json({ error: "Result not found" }); return; }

  if (req.user!.role === "patient" && req.user!.id !== result.patientId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const [patient] = await db.select().from(usersTable).where(eq(usersTable.id, result.patientId));
  res.json({ ...result, patientName: patient?.fullName ?? null });
});

export default router;
