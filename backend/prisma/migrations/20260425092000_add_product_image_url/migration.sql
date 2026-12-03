-- Permite almacenar URL de imagen del producto (Cloudinary u otro CDN).
ALTER TABLE "Product"
ADD COLUMN "imageUrl" TEXT;
