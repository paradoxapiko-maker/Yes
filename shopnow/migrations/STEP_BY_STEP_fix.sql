-- ============================================
-- FULLSTÄNDIG LÖSNING: Lägg till och använd delivery_status
-- ============================================
-- KÖR DETTA I TURSO SQL CONSOLE (hela blocket på en gång)

-- STEG 1: Kontrollera om kolumnen redan finns
-- (Om detta ger fel är det OK, då finns kolumnen inte än)
SELECT delivery_status FROM orders LIMIT 1;

-- STEG 2: Lägg till den nya kolumnen delivery_status
-- SQLite ALTER TABLE är begränsad, så vi måste vara försiktiga
ALTER TABLE orders ADD COLUMN delivery_status TEXT;

-- STEG 3: Uppdatera ordernummer SN-MXF5G7TO-27R1 med ditt exakta kommando
UPDATE orders
SET delivery_status = 'Paketet har skickats',
    updated_at = datetime('now')
WHERE order_number = 'SN-MXF5G7TO-27R1';

-- STEG 4: Verifiera att det fungerade
SELECT 
  order_number,
  customer_name,
  status AS order_status,
  delivery_status,
  updated_at
FROM orders
WHERE order_number = 'SN-MXF5G7TO-27R1';

-- ============================================
-- FÖRVÄNTAD OUTPUT:
-- order_number: SN-MXF5G7TO-27R1
-- delivery_status: Paketet har skickats
-- ============================================
