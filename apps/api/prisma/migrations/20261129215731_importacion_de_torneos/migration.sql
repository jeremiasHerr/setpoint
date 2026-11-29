-- AlterTable
ALTER TABLE "torneos" ADD COLUMN     "importacionId" INTEGER;

-- CreateIndex
CREATE INDEX "torneos_importacionId_idx" ON "torneos"("importacionId");

-- AddForeignKey
ALTER TABLE "torneos" ADD CONSTRAINT "torneos_importacionId_fkey" FOREIGN KEY ("importacionId") REFERENCES "importaciones_padron"("id") ON DELETE SET NULL ON UPDATE CASCADE;
