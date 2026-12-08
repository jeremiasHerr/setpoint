-- AlterTable
ALTER TABLE "torneos" ADD COLUMN     "sumaAlRanking" BOOLEAN NOT NULL DEFAULT true;

-- Los del circuito ya publicados sin torneo del calendario, en un circuito con ranking, no suman:
-- se marcan así, para que el formulario lo muestre elegido (decisión 216). Los borradores quedan
-- sin elegir.
UPDATE "torneos" t
SET "sumaAlRanking" = false
FROM "categorias" c, "organizaciones" o
WHERE c."id" = t."categoriaId"
  AND o."id" = t."organizacionId"
  AND NOT c."suelta"
  AND o."usaRanking"
  AND t."etapaId" IS NULL
  AND t."estado" <> 'BORRADOR';
