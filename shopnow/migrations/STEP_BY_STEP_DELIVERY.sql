-- ============================================
-- STEG-FÖR-STEG LEVERANSUPPDATERING
-- ============================================
-- Kör dessa kommandon ETT I TAGET när varje händelse inträffar
-- Ersätt 'SN-MXF5G7TO-27R1' med ditt ordernummer

-- ============================================
-- STEG 1: Paketet har skickats
-- ============================================
-- Kör detta när paketet skickas från lagret

UPDATE deliveries
SET status = 'SHIPPED',
    carrier = 'PostNord',
    tracking_number = 'DITT-SPÅRNINGSNUMMER',
    tracking_url = 'https://tracking.postnord.com/tracking.html?id=DITT-SPÅRNINGSNUMMER',
    updated_at = datetime('now')
WHERE order_id = (SELECT id FROM orders WHERE order_number = 'SN-MXF5G7TO-27R1');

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
  AND NOT EXISTS (SELECT 1 FROM delivery_events e WHERE e.delivery_id = d.id AND e.status = 'SHIPPED');

UPDATE orders
SET status = 'SHIPPED',
    carrier = 'PostNord',
    tracking_number = 'DITT-SPÅRNINGSNUMMER',
    tracking_url = 'https://tracking.postnord.com/tracking.html?id=DITT-SPÅRNINGSNUMMER',
    shipped_at = datetime('now'),
    updated_at = datetime('now')
WHERE order_number = 'SN-MXF5G7TO-27R1';


-- ============================================
-- STEG 2: Paketet är under transport
-- ============================================
-- Kör detta när paketet är på väg (t.ex. nästa dag)

UPDATE deliveries
SET status = 'IN_TRANSIT',
    updated_at = datetime('now')
WHERE order_id = (SELECT id FROM orders WHERE order_number = 'SN-MXF5G7TO-27R1');

INSERT INTO delivery_events (id, delivery_id, status, title, description, location, created_at)
SELECT
  lower(hex(randomblob(16))),
  d.id,
  'IN_TRANSIT',
  'Paketet är under transport',
  'Paketet är på väg till dig.',
  'Stockholm',
  datetime('now')
FROM deliveries d
JOIN orders o ON o.id = d.order_id
WHERE o.order_number = 'SN-MXF5G7TO-27R1'
  AND NOT EXISTS (SELECT 1 FROM delivery_events e WHERE e.delivery_id = d.id AND e.status = 'IN_TRANSIT');


-- ============================================
-- STEG 3: Paketet är ute för leverans
-- ============================================
-- Kör detta på leveransdagen när chauffören hämtar paketet

UPDATE deliveries
SET status = 'OUT_FOR_DELIVERY',
    updated_at = datetime('now')
WHERE order_id = (SELECT id FROM orders WHERE order_number = 'SN-MXF5G7TO-27R1');

INSERT INTO delivery_events (id, delivery_id, status, title, description, location, created_at)
SELECT
  lower(hex(randomblob(16))),
  d.id,
  'OUT_FOR_DELIVERY',
  'Paketet är ute för leverans',
  'Paketet kommer att levereras idag.',
  NULL,
  datetime('now')
FROM deliveries d
JOIN orders o ON o.id = d.order_id
WHERE o.order_number = 'SN-MXF5G7TO-27R1'
  AND NOT EXISTS (SELECT 1 FROM delivery_events e WHERE e.delivery_id = d.id AND e.status = 'OUT_FOR_DELIVERY');


-- ============================================
-- STEG 4: Levererat
-- ============================================
-- Kör detta när paketet har levererats till kunden

UPDATE deliveries
SET status = 'DELIVERED',
    updated_at = datetime('now')
WHERE order_id = (SELECT id FROM orders WHERE order_number = 'SN-MXF5G7TO-27R1');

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
WHERE o.order_number = 'SN-MXF5G7TO-27R1'
  AND NOT EXISTS (SELECT 1 FROM delivery_events e WHERE e.delivery_id = d.id AND e.status = 'DELIVERED');

UPDATE orders
SET status = 'DELIVERED',
    delivered_at = datetime('now'),
    updated_at = datetime('now')
WHERE order_number = 'SN-MXF5G7TO-27R1';


-- ============================================
-- VERIFIERA: Visa alla steg
-- ============================================

SELECT 
  de.created_at AS tidpunkt,
  de.title AS händelse,
  de.description AS beskrivning,
  de.location AS plats
FROM orders o
JOIN deliveries d ON d.order_id = o.id
JOIN delivery_events de ON de.delivery_id = d.id
WHERE o.order_number = 'SN-MXF5G7TO-27R1'
ORDER BY de.created_at ASC;
