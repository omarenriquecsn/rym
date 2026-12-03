import type { Request, Response } from "express";
import { z } from "zod";
import * as productService from "../services/product.service";
import { parseListProductsQuery } from "../utils/parseQuery";

const moneyString = z
  .string()
  .regex(/^\d+(\.\d+)?$/, "Debe ser un número decimal válido");

const createBodySchema = z.object({
  name: z.string().min(1),
  sku: z.string().nullable().optional(),
  imageUrl: z.string().url().nullable().optional(),
  barcode: z.string().nullable().optional(),
  ubicacion: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  vehicleBrand: z.string().nullable().optional(),
  sparePartBrand: z.string().nullable().optional(),
  currency: z.string().min(3).max(3).optional(),
  minStock: z.coerce.number().int().min(0).optional(),
  category: z.string().nullable().optional(),
  stock: z.coerce.number().int().min(0).optional(),
  precio_compra: moneyString,
  precio_venta: moneyString,
  supplierId: z.string().uuid().nullable().optional(),
});

const updateBodySchema = z.object({
  name: z.string().min(1).optional(),
  sku: z.string().nullable().optional(),
  imageUrl: z.string().url().nullable().optional(),
  barcode: z.string().nullable().optional(),
  ubicacion: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  vehicleBrand: z.string().nullable().optional(),
  sparePartBrand: z.string().nullable().optional(),
  currency: z.string().min(3).max(3).optional(),
  minStock: z.coerce.number().int().min(0).optional(),
  category: z.string().nullable().optional(),
  stock: z.coerce.number().int().min(0).optional(),
  precio_compra: moneyString.optional(),
  precio_venta: moneyString.optional(),
  supplierId: z.string().uuid().nullable().optional(),
});

const idParamSchema = z.object({
  id: z.string().uuid(),
});

export async function getPublicProducts(
  req: Request,
  res: Response,
): Promise<void> {
  const query = parseListProductsQuery(req.query as Record<string, unknown>);
  const data = await productService.listPublicProducts(query);
  res.status(200).json({ success: true, data });
}

export async function listProducts(req: Request, res: Response): Promise<void> {
  const query = parseListProductsQuery(req.query as Record<string, unknown>);
  const data = await productService.listProductsFull(query);
  res.status(200).json({ success: true, data });
}



const barcodeQuerySchema = z.object({
  code: z.string().min(1).max(128),
});

export async function getProductByBarcode(
  req: Request,
  res: Response,
): Promise<void> {
  const parsed = barcodeQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res
      .status(400)
      .json({ success: false, message: "Código de barras inválido" });
    return;
  }
  const data = await productService.getProductByBarcodeFull(parsed.data.code);
  res.status(200).json({ success: true, data });
}

export async function getProductById(
  req: Request,
  res: Response,
): Promise<void> {
  const params = idParamSchema.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ success: false, message: "Id inválido" });
    return;
  }
  const data = await productService.getProductByIdFull(params.data.id);
  res.status(200).json({ success: true, data });
}

export async function postProduct(req: Request, res: Response): Promise<void> {
  const parsed = createBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Datos inválidos",
      issues: parsed.error.flatten(),
    });
    return;
  }
  const data = await productService.createProduct(parsed.data);
  res.status(201).json({ success: true, data });
}

export async function patchProduct(req: Request, res: Response): Promise<void> {
  const params = idParamSchema.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ success: false, message: "Id inválido" });
    return;
  }
  const parsed = updateBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Datos inválidos",
      issues: parsed.error.flatten(),
    });
    return;
  }
  const data = await productService.updateProduct(params.data.id, parsed.data);
  res.status(200).json({ success: true, data });
}

export async function deleteProduct(
  req: Request,
  res: Response,
): Promise<void> {
  const params = idParamSchema.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ success: false, message: "Id inválido" });
    return;
  }
  await productService.removeProduct(params.data.id);
  res.status(204).send();
}

export async function searchSales(req: Request, res: Response): Promise<void> {
    try {
      const searchTerm = req.query.q as string || '';
      
      const products = await productService.searchProductsForSales(searchTerm);
      
      res.status(200).json(products);
    } catch (error) {
      console.error('Error en ProductController.searchSales:', error);
      res.status(500).json({ error: 'Error interno del servidor al buscar productos con Prisma.' });
    }
}