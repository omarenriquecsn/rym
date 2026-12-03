import { Router } from "express";
import { asyncHandler } from "../middlewares/asyncHandler";
import { authMiddleware } from "../middlewares/auth.middleware";
import * as clientController from "../controllers/client.controller";

const router = Router();

router.use(authMiddleware);
router.get("/", asyncHandler(clientController.listClients));
router.post("/", asyncHandler(clientController.postClient));

export { router as clientRoutes };
