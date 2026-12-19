-- ============================================
-- STEG 2: Uppdatera delivery_status för SN-MXF5G7TO-27R1
-- ============================================
-- Detta är ditt exakta kommando som nu kommer att fungera

UPDATE orders
SET delivery_status = 'Paketet har skickats'
WHERE order_number = 'SN-MXF5G7TO-27R1';

-- Verifiera uppdateringen
SELECT 
  order_number,
  customer_name,
  delivery_status,
  status,
  updated_at
FROM orders
WHERE order_number = 'SN-MXF5G7TO-27R1';
