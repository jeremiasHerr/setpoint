-- CreateEnum
CREATE TYPE "TipoEnvio" AS ENUM ('RECUPERACION', 'CIRCUITO');

-- CreateTable
CREATE TABLE "envios_de_correo" (
    "id" SERIAL NOT NULL,
    "tipo" "TipoEnvio" NOT NULL,
    "email" TEXT NOT NULL,
    "organizacionId" INTEGER,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "envios_de_correo_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "envios_de_correo_email_creadoEn_idx" ON "envios_de_correo"("email", "creadoEn");

-- CreateIndex
CREATE INDEX "envios_de_correo_organizacionId_creadoEn_idx" ON "envios_de_correo"("organizacionId", "creadoEn");

-- CreateIndex
CREATE INDEX "envios_de_correo_creadoEn_idx" ON "envios_de_correo"("creadoEn");

-- AddForeignKey
ALTER TABLE "envios_de_correo" ADD CONSTRAINT "envios_de_correo_organizacionId_fkey" FOREIGN KEY ("organizacionId") REFERENCES "organizaciones"("id") ON DELETE CASCADE ON UPDATE CASCADE;

