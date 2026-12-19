-- ============================================
-- STATUS 3: Beställningen behandlas (PROCESSING)
-- ============================================
-- Använd detta skript när beställningen är under behandling (plockas och packas)
-- Ersätt 'DITT-ORDERNUMMER' med faktiskt ordernummer (t.ex. SN-MXF5G7TO-27R1)

-- Uppdatera leveransstatus
UPDATE deliveries
SET status = 'PROCESSING',
    updated_at = datetime('now')
WHERE order_id = (SELECT id FROM orders WHERE order_number = 'DITT-ORDERNUMMER');

-- Lägg till händelse i leveranshistoriken
INSERT INTO delivery_events (id, delivery_id, status, title, description, location, created_at)
SELECT
  lower(hex(randomblob(16))),
  d.id,
  'PROCESSING',
  'Beställningen behandlas',
  'Vi plockar och kontrollerar dina artiklar.',
  NULL,
  datetime('now')
FROM deliveries d
JOIN orders o ON o.id = d.order_id
WHERE o.order_number = 'DITT-ORDERNUMMER'
  AND NOT EXISTS (
    SELECT 1 FROM delivery_events e 
    WHERE e.delivery_id = d.id 
    AND e.status = 'PROCESSING'
  );

-- Synkronisera med orders-tabellen
UPDATE orders
SET status = 'PROCESSING',
    updated_at = datetime('now')
WHERE order_number = 'DITT-ORDERNUMMER';

-- Verifiera uppdateringen
SELECT 
  o.order_number,
  d.delivery_number,
  d.status AS leveransstatus,
  o.status AS orderstatus,
  d.updated_at AS uppdaterad,
  COUNT(de.id) AS antal_händelser
FROM orders o
JOIN deliveries d ON d.order_id = o.id
LEFT JOIN delivery_events de ON de.delivery_id = d.id
WHERE o.order_number = 'DITT-ORDERNUMMER'
GROUP BY o.order_number, d.delivery_number, d.status, o.status, d.updated_at;
