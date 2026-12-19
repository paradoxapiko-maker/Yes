-- ============================================
-- TEST: Kontrollera databasanslutning och struktur
-- ============================================
-- Kör detta skript först för att verifiera att allt fungerar korrekt

-- 1. Kontrollera att tabellerna finns
SELECT 'orders' AS tabell, COUNT(*) AS antal_rader FROM orders
UNION ALL
SELECT 'deliveries' AS tabell, COUNT(*) AS antal_rader FROM deliveries
UNION ALL
SELECT 'delivery_events' AS tabell, COUNT(*) AS antal_rader FROM delivery_events
UNION ALL
SELECT 'delivery_items' AS tabell, COUNT(*) AS antal_rader FROM delivery_items;

-- 2. Visa alla orders (begränsat till 10)
SELECT 
  order_number,
  status,
  payment_status,
  total,
  customer_email,
  created_at
FROM orders
ORDER BY created_at DESC
LIMIT 10;

-- 3. Kontrollera om order SN-MXF5G7TO-27R1 finns
SELECT 
  id,
  order_number,
  status,
  customer_email,
  total,
  created_at
FROM orders
WHERE order_number = 'SN-MXF5G7TO-27R1';

-- 4. Visa alla leveranser för denna order
SELECT 
  d.delivery_number,
  d.status,
  d.carrier,
  d.tracking_number,
  d.created_at,
  d.updated_at
FROM deliveries d
JOIN orders o ON o.id = d.order_id
WHERE o.order_number = 'SN-MXF5G7TO-27R1';

-- 5. Visa leveranshistorik för denna order
SELECT 
  de.created_at AS tidpunkt,
  de.status AS status_kod,
  de.title AS titel,
  de.description AS beskrivning,
  de.location AS plats
FROM delivery_events de
JOIN deliveries d ON d.id = de.delivery_id
JOIN orders o ON o.id = d.order_id
WHERE o.order_number = 'SN-MXF5G7TO-27R1'
ORDER BY de.created_at ASC;

-- ============================================
-- FÖRVÄNTAT RESULTAT:
-- - Alla tabeller ska finnas och innehålla data
-- - Order SN-MXF5G7TO-27R1 ska finnas (om inte, ersätt med ett faktiskt ordernummer)
-- - En leverans ska vara kopplad till ordern
-- - Minst en händelse ska finnas i leveranshistoriken
-- ============================================
