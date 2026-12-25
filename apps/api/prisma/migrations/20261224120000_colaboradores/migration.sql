-- CreateEnum
CREATE TYPE "RolAdmin" AS ENUM ('TITULAR', 'COLABORADOR');

-- AlterTable
ALTER TABLE "admins_organizacion" ADD COLUMN     "rol" "RolAdmin" NOT NULL DEFAULT 'COLABORADOR';

-- Hasta hoy, el único administrador de cada circuito es quien lo registró (decisión 227).
UPDATE "admins_organizacion" SET "rol" = 'TITULAR';

-- CreateTable
CREATE TABLE "invitaciones_colaborador" (
    "id" SERIAL NOT NULL,
    "organizacionId" INTEGER NOT NULL,
    "email" TEXT NOT NULL,
    "codigoHash" TEXT NOT NULL,
    "venceEn" TIMESTAMP(3) NOT NULL,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "invitaciones_colaborador_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "invitaciones_colaborador_codigoHash_key" ON "invitaciones_colaborador"("codigoHash");

-- CreateIndex
CREATE UNIQUE INDEX "invitaciones_colaborador_organizacionId_email_key" ON "invitaciones_colaborador"("organizacionId", "email");

-- AddForeignKey
ALTER TABLE "invitaciones_colaborador" ADD CONSTRAINT "invitaciones_colaborador_organizacionId_fkey" FOREIGN KEY ("organizacionId") REFERENCES "organizaciones"("id") ON DELETE CASCADE ON UPDATE CASCADE;
