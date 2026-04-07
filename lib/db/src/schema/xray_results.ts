import { pgTable, text, serial, timestamp, integer, real, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const predictionEnum = pgEnum("prediction", ["normal", "pneumonia_bacterial", "pneumonia_viral", "uncertain"]);

export const xrayResultsTable = pgTable("xray_results", {
  id: serial("id").primaryKey(),
  patientId: integer("patient_id").notNull().references(() => usersTable.id),
  imageUrl: text("image_url").notNull(),
  prediction: predictionEnum("prediction").notNull(),
  confidenceScore: real("confidence_score").notNull(),
  findings: text("findings"),
  recommendation: text("recommendation"),
  analyzedBy: text("analyzed_by").notNull().default("AI System"),
  reviewedByDoctorId: integer("reviewed_by_doctor_id").references(() => usersTable.id),
  doctorNotes: text("doctor_notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertXrayResultSchema = createInsertSchema(xrayResultsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertXrayResult = z.infer<typeof insertXrayResultSchema>;
export type XrayResult = typeof xrayResultsTable.$inferSelect;
