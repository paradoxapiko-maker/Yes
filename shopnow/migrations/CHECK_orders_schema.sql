-- ============================================
-- KONTROLLERA: Vilka kolumner finns i orders-tabellen?
-- ============================================

-- Visa alla kolumner i orders-tabellen
PRAGMA table_info(orders);

-- Visa en testrad för att se strukturen
SELECT * FROM orders LIMIT 1;
