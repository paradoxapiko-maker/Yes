-- ============================================
-- KORRIGERAT: Uppdatera order SN-MXF5G7TO-27R1 till "Paketet har skickats"
-- ============================================
-- Detta är det korrekta kommandot för Turso SQL Console
-- Kopiera hela detta block och klistra in direkt

-- 1. Uppdatera leveransstatus till SHIPPED i deliveries-tabellen
UPDATE deliveries
SET status = 'SHIPPED',
    carrier = 'PostNord',
    tracking_number = 'TRACKING123',
    tracking_url = 'https://tracking.postnord.com/tracking.html?id=TRACKING123',
    updated_at = datetime('now')
WHERE order_id = (SELECT id FROM orders WHERE order_number = 'SN-MXF5G7TO-27R1');

-- 2. Lägg till händelse i leveranshistoriken (om den inte redan finns)
INSERT INTO delivery_events (id, delivery_id, status, title, description, location, created_at)
SELECT
  lower(hex(randomblob(16))),
  d.id,
  'SHIPPED',
  'Paketet har skickats',
  'Spårningsnummer: TRACKING123',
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

-- 3. Synkronisera med orders-tabellen
UPDATE orders
SET status = 'SHIPPED',
    carrier = 'PostNord',
    tracking_number = 'TRACKING123',
    tracking_url = 'https://tracking.postnord.com/tracking.html?id=TRACKING123',
    shipped_at = datetime('now'),
    updated_at = datetime('now')
WHERE order_number = 'SN-MXF5G7TO-27R1';

-- 4. Verifiera att uppdateringen lyckades
SELECT 
  o.order_number AS ordernummer,
  o.status AS order_status,
  d.delivery_number AS leveransnummer,
  d.status AS leveransstatus,
  d.carrier AS transportör,
  d.tracking_number AS spårningsnummer,
  o.shipped_at AS skickat_datum,
  o.updated_at AS senast_uppdaterad
FROM orders o
JOIN deliveries d ON d.order_id = o.id
WHERE o.order_number = 'SN-MXF5G7TO-27R1';

-- ============================================
-- INSTRUKTIONER:
-- 1. Ersätt 'TRACKING123' med faktiskt spårningsnummer (3 ställen)
-- 2. Ersätt 'PostNord' med faktisk transportör om annan används (3 ställen)
-- 3. Kopiera hela detta block (alla 4 SQL-kommandon)
-- 4. Klistra in i Turso SQL Console
-- 5. Tryck Enter för att köra
-- ============================================
