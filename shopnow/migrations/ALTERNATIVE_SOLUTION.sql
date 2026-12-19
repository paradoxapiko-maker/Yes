-- ============================================
-- ALTERNATIV LÖSNING: Använd befintliga kolumner
-- ============================================
-- Om ALTER TABLE inte fungerar i Turso, kan du använda befintliga kolumner

-- ALTERNATIV 1: Uppdatera 'status' kolumnen till SHIPPED
-- Detta är det normala sättet och fungerar direkt
UPDATE orders
SET status = 'SHIPPED',
    updated_at = datetime('now')
WHERE order_number = 'SN-MXF5G7TO-27R1';

-- Verifiera
SELECT 
  order_number,
  customer_name,
  status,
  updated_at
FROM orders
WHERE order_number = 'SN-MXF5G7TO-27R1';

-- ALTERNATIV 2: Uppdatera delivery-tabellen istället
-- Delivery-tabellen har mer detaljerade statusar
UPDATE deliveries
SET status = 'SHIPPED',
    updated_at = datetime('now')
WHERE order_id = (SELECT id FROM orders WHERE order_number = 'SN-MXF5G7TO-27R1');

-- Lägg till event med "Paketet har skickats" som title
INSERT INTO delivery_events (id, delivery_id, status, title, description, location, created_at)
SELECT
  lower(hex(randomblob(16))),
  d.id,
  'SHIPPED',
  'Paketet har skickats',
  'Ditt paket är på väg',
  NULL,
  datetime('now')
FROM deliveries d
JOIN orders o ON o.id = d.order_id
WHERE o.order_number = 'SN-MXF5G7TO-27R1'
  AND NOT EXISTS (
    SELECT 1 FROM delivery_events e 
    WHERE e.delivery_id = d.id 
    AND e.status = 'SHIPPED'
  );

-- Verifiera leveransstatus
SELECT 
  o.order_number,
  d.status AS delivery_status,
  de.title AS latest_event_title,
  de.created_at AS event_time
FROM orders o
JOIN deliveries d ON d.order_id = o.id
LEFT JOIN delivery_events de ON de.delivery_id = d.id
WHERE o.order_number = 'SN-MXF5G7TO-27R1'
ORDER BY de.created_at DESC
LIMIT 1;
