import { Router } from "express";
import { asyncHandler } from "../middlewares/asyncHandler";
import { authMiddleware } from "../middlewares/auth.middleware";
import * as productController from "../controllers/product.controller";

const router = Router();

router.get(
  "/public",
  asyncHandler(productController.getPublicProducts)
);

router.use(authMiddleware);

router.get("/", asyncHandler(productController.listProducts));
router.get(
  "/by-barcode",
  asyncHandler(productController.getProductByBarcode)
);
router.get('/search-sales', asyncHandler(productController.searchSales));
router.get("/:id", asyncHandler(productController.getProductById));
router.post("/", asyncHandler(productController.postProduct));
router.patch("/:id", asyncHandler(productController.patchProduct));
router.delete("/:id", asyncHandler(productController.deleteProduct));

export { router as productRoutes };
