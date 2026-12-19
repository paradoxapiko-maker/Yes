-- ============================================
-- STATUS 4: Paketet har skickats (SHIPPED)
-- ============================================
-- Använd detta skript när paketet har skickats
-- Ersätt 'DITT-ORDERNUMMER' med faktiskt ordernummer (t.ex. SN-MXF5G7TO-27R1)
-- Ersätt transportör- och spårningsinformation efter behov

-- Uppdatera leveransstatus med transportör och spårningsnummer
UPDATE deliveries
SET status = 'SHIPPED',
    carrier = 'PostNord',
    tracking_number = 'DITT-SPÅRNINGSNUMMER',
    tracking_url = 'https://tracking.postnord.com/tracking.html?id=DITT-SPÅRNINGSNUMMER',
    updated_at = datetime('now')
WHERE order_id = (SELECT id FROM orders WHERE order_number = 'DITT-ORDERNUMMER');

-- Lägg till händelse i leveranshistoriken
INSERT INTO delivery_events (id, delivery_id, status, title, description, location, created_at)
SELECT
  lower(hex(randomblob(16))),
  d.id,
  'SHIPPED',
  'Paketet har skickats',
  CASE 
    WHEN d.tracking_number IS NOT NULL AND d.tracking_number != 'DITT-SPÅRNINGSNUMMER'
    THEN 'Spårningsnummer: ' || d.tracking_number
    ELSE 'Paketet är på väg till dig.'
  END,
  d.carrier,
  datetime('now')
FROM deliveries d
JOIN orders o ON o.id = d.order_id
WHERE o.order_number = 'DITT-ORDERNUMMER'
  AND NOT EXISTS (
    SELECT 1 FROM delivery_events e 
    WHERE e.delivery_id = d.id 
    AND e.status = 'SHIPPED'
  );

-- Synkronisera med orders-tabellen
UPDATE orders
SET status = 'SHIPPED',
    carrier = 'PostNord',
    tracking_number = 'DITT-SPÅRNINGSNUMMER',
    tracking_url = 'https://tracking.postnord.com/tracking.html?id=DITT-SPÅRNINGSNUMMER',
    shipped_at = datetime('now'),
    updated_at = datetime('now')
WHERE order_number = 'DITT-ORDERNUMMER';

-- Verifiera uppdateringen
SELECT 
  o.order_number,
  d.delivery_number,
  d.status AS leveransstatus,
  d.carrier AS transportör,
  d.tracking_number AS spårningsnummer,
  d.tracking_url AS spårningslänk,
  o.shipped_at AS skickat_datum,
  COUNT(de.id) AS antal_händelser
FROM orders o
JOIN deliveries d ON d.order_id = o.id
LEFT JOIN delivery_events de ON de.delivery_id = d.id
WHERE o.order_number = 'DITT-ORDERNUMMER'
GROUP BY o.order_number, d.delivery_number, d.status, d.carrier, d.tracking_number, d.tracking_url, o.shipped_at;
