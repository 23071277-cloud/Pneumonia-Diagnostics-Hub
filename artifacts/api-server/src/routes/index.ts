import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import usersRouter from "./users";
import patientsRouter from "./patients";
import appointmentsRouter from "./appointments";
import medicalRecordsRouter from "./medical_records";
import xrayRouter from "./xray";
import prescriptionsRouter from "./prescriptions";
import messagesRouter from "./messages";
import paymentsRouter from "./payments";
import symptomsRouter from "./symptoms";
import dashboardRouter from "./dashboard";
import auditRouter from "./audit";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(usersRouter);
router.use(patientsRouter);
router.use(appointmentsRouter);
router.use(medicalRecordsRouter);
router.use(xrayRouter);
router.use(prescriptionsRouter);
router.use(messagesRouter);
router.use(paymentsRouter);
router.use(symptomsRouter);
router.use(dashboardRouter);
router.use(auditRouter);

export default router;
