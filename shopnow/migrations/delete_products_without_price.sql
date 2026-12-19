-- =============================================================================
-- Radera produkter som saknar pris (NULL, tomt värde eller 0)
-- Kompatibel med SQLite / Turso (libSQL)
--
-- OBS: Ändrar ingen tabellstruktur och påverkar endast rader i tabellen
-- `products` där `price` är NULL, tom/blanksteg eller 0.
-- Produkter med giltiga priser (numeriska > 0 eller textpriser som "$12.99")
-- lämnas helt orörda.
-- =============================================================================

-- (Valfritt) STEG 1: Förhandsgranska vilka produkter som kommer att raderas.
-- Avkommentera och kör denna SELECT först om du vill kontrollera urvalet:
--
-- SELECT id, name, price, typeof(price) AS price_type
-- FROM products
-- WHERE price IS NULL
--    OR TRIM(CAST(price AS TEXT)) = ''
--    OR (typeof(price) IN ('integer', 'real') AND price = 0)
--    OR (
--      typeof(price) = 'text'
--      AND REPLACE(TRIM(price), ',', '.') GLOB '[0-9.]*'
--      AND CAST(REPLACE(TRIM(price), ',', '.') AS REAL) = 0
--    );

-- STEG 2: Radera produkterna som saknar giltigt pris
DELETE FROM products
WHERE price IS NULL
   OR TRIM(CAST(price AS TEXT)) = ''
   OR (typeof(price) IN ('integer', 'real') AND price = 0)
   OR (
     typeof(price) = 'text'
     AND REPLACE(TRIM(price), ',', '.') GLOB '[0-9.]*'
     AND CAST(REPLACE(TRIM(price), ',', '.') AS REAL) = 0
   );

-- (Valfritt) STEG 3: Verifiera att inga produkter utan pris finns kvar:
--
-- SELECT COUNT(*) AS remaining_without_price
-- FROM products
-- WHERE price IS NULL
--    OR TRIM(CAST(price AS TEXT)) = ''
--    OR (typeof(price) IN ('integer', 'real') AND price = 0)
--    OR (
--      typeof(price) = 'text'
--      AND REPLACE(TRIM(price), ',', '.') GLOB '[0-9.]*'
--      AND CAST(REPLACE(TRIM(price), ',', '.') AS REAL) = 0
--    );
