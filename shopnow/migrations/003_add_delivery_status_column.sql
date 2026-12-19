-- ============================================
-- STEG 1: Lägg till kolumnen delivery_status i orders-tabellen
-- ============================================
-- Detta gör att ditt kommando kommer att fungera

-- Lägg till den nya kolumnen
ALTER TABLE orders 
ADD COLUMN delivery_status TEXT;

-- Verifiera att kolumnen har lagts till
PRAGMA table_info(orders);
