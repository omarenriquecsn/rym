import express from "express";
import cors from "cors";
import helmet from "helmet";
import { authRoutes } from "./routes/auth.routes";
import { productRoutes } from "./routes/product.routes";
import { saleRoutes } from "./routes/sale.routes";
import { supplierRoutes } from "./routes/supplier.routes";
import { clientRoutes } from "./routes/client.routes";
import { errorMiddleware } from "./middlewares/error.middleware";
import { notFoundMiddleware } from "./middlewares/notFound.middleware";

export function createApp(): express.Application {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: process.env.CORS_ORIGIN?.split(",").map((o) => o.trim()) ?? true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
    })
  );
  app.use(express.json({ limit: "1mb" }));

  const apiRouter = express.Router();

  apiRouter.get("/health", (_req, res) => {
    res.status(200).json({ ok: true });
  });
  apiRouter.use("/auth", authRoutes);
  apiRouter.use("/products", productRoutes);
  apiRouter.use("/sales", saleRoutes);
  apiRouter.use("/suppliers", supplierRoutes);
  apiRouter.use("/clients", clientRoutes);

  app.use(apiRouter);
  app.use("/api", apiRouter);

  app.use(notFoundMiddleware);
  app.use(errorMiddleware);

  return app;
}
