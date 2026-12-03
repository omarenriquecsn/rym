import type { Request, Response } from "express";
import { z } from "zod";
import * as supplierService from "../services/supplier.service";

const createBodySchema = z.object({
  name: z.string().min(1),
  email: z.string().email().nullable().optional(),
  phone: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
});

export async function listSuppliers(_req: Request, res: Response): Promise<void> {
  const data = await supplierService.listSuppliers();
  res.status(200).json({ success: true, data });
}

export async function postSupplier(req: Request, res: Response): Promise<void> {
  const parsed = createBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Datos inválidos",
      issues: parsed.error.flatten(),
    });
    return;
  }
  const data = await supplierService.createSupplier(parsed.data);
  res.status(201).json({ success: true, data });
}
