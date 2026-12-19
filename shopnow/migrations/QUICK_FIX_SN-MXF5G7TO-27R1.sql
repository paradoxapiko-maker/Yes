-- ============================================
-- SNABBFIX: Uppdatera SN-MXF5G7TO-27R1 till SHIPPED
-- ============================================
-- Kopiera och klistra in HELA detta block i Turso SQL Console

-- Uppdatera deliveries-tabellen
UPDATE deliveries
SET status = 'SHIPPED',
    carrier = 'PostNord',
    tracking_number = 'DITT-SPÅRNINGSNUMMER',
    tracking_url = 'https://tracking.postnord.com/tracking.html?id=DITT-SPÅRNINGSNUMMER',
    updated_at = datetime('now')
WHERE order_id = (SELECT id FROM orders WHERE order_number = 'SN-MXF5G7TO-27R1');

-- Lägg till händelse i leveranshistoriken
INSERT INTO delivery_events (id, delivery_id, status, title, description, location, created_at)
SELECT
  lower(hex(randomblob(16))),
  d.id,
  'SHIPPED',
  'Paketet har skickats',
  'Spårningsnummer: DITT-SPÅRNINGSNUMMER',
  'PostNord',
  datetime('now')
FROM deliveries d
JOIN orders o ON o.id = d.order_id
WHERE o.order_number = 'SN-MXF5G7TO-27R1'
  AND NOT EXISTS (
    SELECT 1 FROM delivery_events e 
    WHERE e.delivery_id = d.id 
    AND e.status = 'SHIPPED'
  );

-- Synkronisera orders-tabellen (använd 'status', INTE 'delivery_status')
UPDATE orders
SET status = 'SHIPPED',
    carrier = 'PostNord',
    tracking_number = 'DITT-SPÅRNINGSNUMMER',
    tracking_url = 'https://tracking.postnord.com/tracking.html?id=DITT-SPÅRNINGSNUMMER',
    shipped_at = datetime('now'),
    updated_at = datetime('now')
WHERE order_number = 'SN-MXF5G7TO-27R1';

-- Verifiera (se resultatet)
SELECT 
  o.order_number,
  o.status,
  d.status AS delivery_status,
  d.carrier,
  d.tracking_number,
  o.shipped_at
FROM orders o
JOIN deliveries d ON d.order_id = o.id
WHERE o.order_number = 'SN-MXF5G7TO-27R1';
