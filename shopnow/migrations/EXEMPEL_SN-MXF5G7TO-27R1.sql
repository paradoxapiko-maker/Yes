-- ============================================
-- EXEMPEL: Uppdatera order SN-MXF5G7TO-27R1 till "Paketet har skickats"
-- ============================================
-- Detta är ett komplett exempel baserat på din ursprungliga förfrågan
-- Kopiera och klistra in direkt i Turso SQL Console

-- Uppdatera leveransstatus till SHIPPED
UPDATE deliveries
SET status = 'SHIPPED',
    carrier = 'PostNord',
    tracking_number = '1234567890SE',
    tracking_url = 'https://tracking.postnord.com/tracking.html?id=1234567890SE',
    updated_at = datetime('now')
WHERE order_id = (SELECT id FROM orders WHERE order_number = 'SN-MXF5G7TO-27R1');

-- Lägg till händelse i leveranshistoriken
INSERT INTO delivery_events (id, delivery_id, status, title, description, location, created_at)
SELECT
  lower(hex(randomblob(16))),
  d.id,
  'SHIPPED',
  'Paketet har skickats',
  'Spårningsnummer: 1234567890SE',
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

-- Synkronisera med orders-tabellen
UPDATE orders
SET status = 'SHIPPED',
    carrier = 'PostNord',
    tracking_number = '1234567890SE',
    tracking_url = 'https://tracking.postnord.com/tracking.html?id=1234567890SE',
    shipped_at = datetime('now'),
    updated_at = datetime('now')
WHERE order_number = 'SN-MXF5G7TO-27R1';

-- Verifiera att uppdateringen lyckades
SELECT 
  o.order_number AS ordernummer,
  d.delivery_number AS leveransnummer,
  d.status AS leveransstatus,
  d.carrier AS transportör,
  d.tracking_number AS spårningsnummer,
  d.tracking_url AS spårningslänk,
  o.shipped_at AS skickat_datum,
  o.updated_at AS senast_uppdaterad
FROM orders o
JOIN deliveries d ON d.order_id = o.id
WHERE o.order_number = 'SN-MXF5G7TO-27R1';

-- Visa komplett leveranshistorik för denna order
SELECT 
  de.created_at AS tidpunkt,
  de.status AS status_kod,
  de.title AS titel,
  de.description AS beskrivning,
  de.location AS plats
FROM orders o
JOIN deliveries d ON d.order_id = o.id
JOIN delivery_events de ON de.delivery_id = d.id
WHERE o.order_number = 'SN-MXF5G7TO-27R1'
ORDER BY de.created_at ASC;

-- ============================================
-- RESULTAT: 
-- ✅ Leveransstatus uppdaterad till "SHIPPED"
-- ✅ Händelse tillagd i leveranshistorik med tidsstämpel
-- ✅ Orders-tabell synkroniserad
-- ✅ Visas automatiskt på kundens "Mina beställningar"-sida
-- ============================================
