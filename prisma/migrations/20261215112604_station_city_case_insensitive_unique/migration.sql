-- DropIndex
DROP INDEX "stations_city_key";

-- CreateIndex
CREATE UNIQUE INDEX "stations_city_lower_key"
ON "stations" (LOWER("city"));