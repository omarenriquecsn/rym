import { Router } from "express";
import { asyncHandler } from "../middlewares/asyncHandler";
import { authMiddleware } from "../middlewares/auth.middleware";
import * as saleController from "../controllers/sale.controller";

const router = Router();

router.use(authMiddleware);
router.get("/", asyncHandler(saleController.listSales));
router.post("/", asyncHandler(saleController.postSale));

export { router as saleRoutes };
