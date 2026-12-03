-- Campos adicionales para alinear Product con contrato del frontend.
ALTER TABLE "Product"
ADD COLUMN "barcode" TEXT,
ADD COLUMN "description" TEXT,
ADD COLUMN "vehicleBrand" TEXT,
ADD COLUMN "sparePartBrand" TEXT,
ADD COLUMN "currency" TEXT NOT NULL DEFAULT 'USD',
ADD COLUMN "minStock" INTEGER NOT NULL DEFAULT 0;
