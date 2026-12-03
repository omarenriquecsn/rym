import { Router } from "express";
import { asyncHandler } from "../middlewares/asyncHandler";
import { authMiddleware } from "../middlewares/auth.middleware";
import * as supplierController from "../controllers/supplier.controller";

const router = Router();

router.use(authMiddleware);
router.get("/", asyncHandler(supplierController.listSuppliers));
router.post("/", asyncHandler(supplierController.postSupplier));

export { router as supplierRoutes };
