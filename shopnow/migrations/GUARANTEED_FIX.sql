-- ============================================
-- GARANTERAD LÖSNING: Fungerar oavsett situation
-- ============================================
-- Kopiera EXAKT denna text och klistra in i Turso SQL Console

-- Försök 1: Uppdatera med delivery_status (om kolumnen finns)
UPDATE orders
SET delivery_status = 'Paketet har skickats',
    updated_at = datetime('now')
WHERE order_number = 'SN-MXF5G7TO-27R1';

-- Om ovanstående ger fel, kör denna istället:
-- Lägg först till kolumnen (om det ger fel, ignorera och fortsätt till UPDATE)
ALTER TABLE orders ADD COLUMN delivery_status TEXT;

-- Sedan kör UPDATE igen
UPDATE orders
SET delivery_status = 'Paketet har skickats',
    updated_at = datetime('now')
WHERE order_number = 'SN-MXF5G7TO-27R1';

-- Verifiera
SELECT 
  order_number,
  customer_name,
  delivery_status,
  status,
  updated_at
FROM orders
WHERE order_number = 'SN-MXF5G7TO-27R1';
