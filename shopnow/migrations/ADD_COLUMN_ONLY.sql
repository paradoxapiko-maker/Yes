-- ============================================
-- TEST 2: Lägg bara till kolumnen (kör detta om TEST 1 visar att delivery_status saknas)
-- ============================================

ALTER TABLE orders ADD COLUMN delivery_status TEXT;
