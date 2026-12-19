-- ============================================
-- TURSO-KOMPATIBEL LÖSNING
-- ============================================
-- Kör dessa kommandon ETT I TAGET i Turso SQL Console

-- KOMMANDO 1: Lägg till kolumnen
-- Kopiera och kör detta först, tryck Enter, vänta på bekräftelse
ALTER TABLE orders ADD COLUMN delivery_status TEXT;

-- KOMMANDO 2: Uppdatera ordern
-- Efter att kommando 1 lyckades, kopiera och kör detta
UPDATE orders
SET delivery_status = 'Paketet har skickats'
WHERE order_number = 'SN-MXF5G7TO-27R1';

-- KOMMANDO 3: Verifiera resultatet
-- Kopiera och kör detta för att se att det fungerade
SELECT 
  order_number,
  customer_name,
  delivery_status,
  status,
  updated_at
FROM orders
WHERE order_number = 'SN-MXF5G7TO-27R1';
