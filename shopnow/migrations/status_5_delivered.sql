-- ============================================
-- STATUS 5: Levererat (DELIVERED)
-- ============================================
-- Använd detta skript när paketet har levererats till kunden
-- Ersätt 'DITT-ORDERNUMMER' med faktiskt ordernummer (t.ex. SN-MXF5G7TO-27R1)

-- Uppdatera leveransstatus
UPDATE deliveries
SET status = 'DELIVERED',
    updated_at = datetime('now')
WHERE order_id = (SELECT id FROM orders WHERE order_number = 'DITT-ORDERNUMMER');

-- Lägg till händelse i leveranshistoriken
INSERT INTO delivery_events (id, delivery_id, status, title, description, location, created_at)
SELECT
  lower(hex(randomblob(16))),
  d.id,
  'DELIVERED',
  'Levererat',
  'Paketet har levererats till dig.',
  NULL,
  datetime('now')
FROM deliveries d
JOIN orders o ON o.id = d.order_id
WHERE o.order_number = 'DITT-ORDERNUMMER'
  AND NOT EXISTS (
    SELECT 1 FROM delivery_events e 
    WHERE e.delivery_id = d.id 
    AND e.status = 'DELIVERED'
  );

-- Synkronisera med orders-tabellen
UPDATE orders
SET status = 'DELIVERED',
    delivered_at = datetime('now'),
    updated_at = datetime('now')
WHERE order_number = 'DITT-ORDERNUMMER';

-- Verifiera uppdateringen och visa komplett leveranshistorik
SELECT 
  o.order_number AS ordernummer,
  d.delivery_number AS leveransnummer,
  d.status AS leveransstatus,
  o.delivered_at AS levererat_datum,
  COUNT(de.id) AS antal_händelser_totalt
FROM orders o
JOIN deliveries d ON d.order_id = o.id
LEFT JOIN delivery_events de ON de.delivery_id = d.id
WHERE o.order_number = 'DITT-ORDERNUMMER'
GROUP BY o.order_number, d.delivery_number, d.status, o.delivered_at;

-- Visa hela leveranshistoriken
SELECT 
  de.created_at AS tidpunkt,
  de.status AS status_kod,
  de.title AS titel,
  de.description AS beskrivning,
  de.location AS plats
FROM orders o
JOIN deliveries d ON d.order_id = o.id
JOIN delivery_events de ON de.delivery_id = d.id
WHERE o.order_number = 'DITT-ORDERNUMMER'
ORDER BY de.created_at ASC;
