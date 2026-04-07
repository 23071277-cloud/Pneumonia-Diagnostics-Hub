import { pgTable, text, serial, timestamp, integer, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";
import { appointmentsTable } from "./appointments";

export const severityEnum = pgEnum("severity", ["mild", "moderate", "severe"]);

export const symptomsTable = pgTable("symptoms", {
  id: serial("id").primaryKey(),
  patientId: integer("patient_id").notNull().references(() => usersTable.id),
  appointmentId: integer("appointment_id").references(() => appointmentsTable.id),
  symptoms: text("symptoms").array().notNull(),
  severity: severityEnum("severity").notNull(),
  duration: text("duration"),
  additionalNotes: text("additional_notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertSymptomSchema = createInsertSchema(symptomsTable).omit({ id: true, createdAt: true });
export type InsertSymptom = z.infer<typeof insertSymptomSchema>;
export type Symptom = typeof symptomsTable.$inferSelect;
