-- ============================================
-- SVENSKA LEVERANSSTATUSUPPDATERINGAR
-- ============================================
-- Använd dessa kommandon för att uppdatera leveransstatus
-- Ersätt 'SN-MXF5G7TO-27R1' med ditt ordernummer

-- ============================================
-- STATUS 1: Paketet har skickats (SHIPPED)
-- ============================================

-- Uppdatera leveransstatus
UPDATE deliveries
SET status = 'SHIPPED',
    carrier = 'PostNord',
    tracking_number = 'DITT-SPÅRNINGSNUMMER',
    tracking_url = 'https://tracking.postnord.com/tracking.html?id=DITT-SPÅRNINGSNUMMER',
    updated_at = datetime('now')
WHERE order_id = (SELECT id FROM orders WHERE order_number = 'SN-MXF5G7TO-27R1');

-- Lägg till händelse (om den inte redan finns)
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
    WHERE e.delivery_id = d.id AND e.status = 'SHIPPED'
  );

-- Synkronisera orders-tabellen
UPDATE orders
SET status = 'SHIPPED',
    carrier = 'PostNord',
    tracking_number = 'DITT-SPÅRNINGSNUMMER',
    tracking_url = 'https://tracking.postnord.com/tracking.html?id=DITT-SPÅRNINGSNUMMER',
    shipped_at = datetime('now'),
    updated_at = datetime('now')
WHERE order_number = 'SN-MXF5G7TO-27R1';


-- ============================================
-- STATUS 2: Paketet är under transport (IN_TRANSIT)
-- ============================================

-- Uppdatera leveransstatus
UPDATE deliveries
SET status = 'IN_TRANSIT',
    updated_at = datetime('now')
WHERE order_id = (SELECT id FROM orders WHERE order_number = 'SN-MXF5G7TO-27R1');

-- Lägg till händelse (om den inte redan finns)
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
  AND NOT EXISTS (
    SELECT 1 FROM delivery_events e 
    WHERE e.delivery_id = d.id AND e.status = 'IN_TRANSIT'
  );


-- ============================================
-- STATUS 3: Paketet är ute för leverans (OUT_FOR_DELIVERY)
-- ============================================

-- Uppdatera leveransstatus
UPDATE deliveries
SET status = 'OUT_FOR_DELIVERY',
    updated_at = datetime('now')
WHERE order_id = (SELECT id FROM orders WHERE order_number = 'SN-MXF5G7TO-27R1');

-- Lägg till händelse (om den inte redan finns)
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
  AND NOT EXISTS (
    SELECT 1 FROM delivery_events e 
    WHERE e.delivery_id = d.id AND e.status = 'OUT_FOR_DELIVERY'
  );


-- ============================================
-- STATUS 4: Levererat (DELIVERED)
-- ============================================

-- Uppdatera leveransstatus
UPDATE deliveries
SET status = 'DELIVERED',
    updated_at = datetime('now')
WHERE order_id = (SELECT id FROM orders WHERE order_number = 'SN-MXF5G7TO-27R1');

-- Lägg till händelse (om den inte redan finns)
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
  AND NOT EXISTS (
    SELECT 1 FROM delivery_events e 
    WHERE e.delivery_id = d.id AND e.status = 'DELIVERED'
  );

-- Synkronisera orders-tabellen
UPDATE orders
SET status = 'DELIVERED',
    delivered_at = datetime('now'),
    updated_at = datetime('now')
WHERE order_number = 'SN-MXF5G7TO-27R1';


-- ============================================
-- VERIFIERA RESULTAT
-- ============================================

-- Visa nuvarande leveransstatus
SELECT 
  o.order_number AS ordernummer,
  o.customer_name AS kund,
  d.delivery_number AS leveransnummer,
  d.status AS leveransstatus,
  d.carrier AS transportör,
  d.tracking_number AS spårningsnummer,
  o.shipped_at AS skickat,
  o.delivered_at AS levererat
FROM orders o
JOIN deliveries d ON d.order_id = o.id
WHERE o.order_number = 'SN-MXF5G7TO-27R1';

-- Visa komplett leveranshistorik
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

-- ============================================
-- INSTRUKTIONER:
-- 1. Ersätt 'SN-MXF5G7TO-27R1' med ditt ordernummer
-- 2. Ersätt 'DITT-SPÅRNINGSNUMMER' med faktiskt spårningsnummer
-- 3. Ersätt 'PostNord' med faktisk transportör
-- 4. Ersätt 'Stockholm' med faktisk plats
-- 5. Kopiera blocket för den status du vill uppdatera
-- 6. Klistra in i Turso SQL Console
-- ============================================
