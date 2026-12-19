-- ============================================
-- STATUS 1: Beställning mottagen (ORDER_RECEIVED)
-- ============================================
-- Använd detta skript när en beställning har mottagits
-- Ersätt 'DITT-ORDERNUMMER' med faktiskt ordernummer (t.ex. SN-MXF5G7TO-27R1)

-- Uppdatera leveransstatus
UPDATE deliveries
SET status = 'ORDER_RECEIVED',
    updated_at = datetime('now')
WHERE order_id = (SELECT id FROM orders WHERE order_number = 'DITT-ORDERNUMMER');

-- Lägg till händelse i leveranshistoriken
INSERT INTO delivery_events (id, delivery_id, status, title, description, location, created_at)
SELECT
  lower(hex(randomblob(16))),
  d.id,
  'ORDER_RECEIVED',
  'Beställning mottagen',
  'Vi har tagit emot din beställning.',
  NULL,
  datetime('now')
FROM deliveries d
JOIN orders o ON o.id = d.order_id
WHERE o.order_number = 'DITT-ORDERNUMMER'
  AND NOT EXISTS (
    SELECT 1 FROM delivery_events e 
    WHERE e.delivery_id = d.id 
    AND e.status = 'ORDER_RECEIVED'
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
  d.updated_at AS uppdaterad,
  COUNT(de.id) AS antal_händelser
FROM orders o
JOIN deliveries d ON d.order_id = o.id
LEFT JOIN delivery_events de ON de.delivery_id = d.id
WHERE o.order_number = 'DITT-ORDERNUMMER'
GROUP BY o.order_number, d.delivery_number, d.status, d.updated_at;
