import type { Request, Response } from "express";
import { z } from "zod";
import * as saleService from "../services/sale.service";

const listQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(500).optional(),
});

export async function listSales(req: Request, res: Response): Promise<void> {
  const parsed = listQuerySchema.safeParse(req.query);
  const limit = parsed.success ? parsed.data.limit : undefined;
  const data = await saleService.listSales(limit ?? 500);
  res.status(200).json({ success: true, data });
}

const moneyString = z
  .string()
  .regex(/^\d+(\.\d+)?$/, "Debe ser un número decimal válido");

const createBodySchema = z.object({
  productId: z.string().uuid(),
  quantity: z.coerce.number().int().positive(),
  clientId: z.string().uuid().nullable().optional(),
  precioUnitario: moneyString.optional(),
});

export async function postSale(req: Request, res: Response): Promise<void> {
  const parsed = createBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Datos inválidos",
      issues: parsed.error.flatten(),
    });
    return;
  }

  const data = await saleService.registerSale({
    productId: parsed.data.productId,
    quantity: parsed.data.quantity,
    clientId: parsed.data.clientId ?? null,
    precioUnitario: parsed.data.precioUnitario,
  });
  res.status(201).json({ success: true, data });
}
