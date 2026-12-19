-- ============================================
-- TVINGA TURSO ATT LÄGGA TILL KOLUMNEN
-- ============================================
-- Kör detta kommando EXAKT som det är i Turso SQL Console

ALTER TABLE orders ADD COLUMN delivery_status TEXT DEFAULT NULL;

-- Om ovanstående ger fel "duplicate column name", då finns kolumnen redan
-- I så fall, kör bara UPDATE:

UPDATE orders
SET delivery_status = 'Paketet har skickats',
    updated_at = datetime('now')
WHERE order_number = 'SN-MXF5G7TO-27R1';

-- Verifiera
SELECT * FROM orders WHERE order_number = 'SN-MXF5G7TO-27R1';
