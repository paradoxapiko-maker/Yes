-- SQL-skript för leveransstatusuppdateringar i Turso Console
-- Använd ordernummer för att uppdatera leveransstatus
-- Varje statusändring sparas automatiskt i delivery_events med datum och tid

-- ============================================
-- Status 1: Beställning mottagen (ORDER_RECEIVED)
-- ============================================
-- Uppdatera status till "Beställning mottagen"
UPDATE deliveries
SET status = 'ORDER_RECEIVED',
    updated_at = datetime('now')
WHERE order_id = (SELECT id FROM orders WHERE order_number = 'SN-MXF5G7TO-27R1');

-- Lägg till händelse i historiken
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
WHERE o.order_number = 'SN-MXF5G7TO-27R1';

-- Uppdatera orders-tabellen (synkronisera status)
UPDATE orders
SET status = 'PROCESSING',
    updated_at = datetime('now')
WHERE order_number = 'SN-MXF5G7TO-27R1';


-- ============================================
-- Status 2: Betalning bekräftad (PAYMENT_CONFIRMED)
-- ============================================
-- Uppdatera status till "Betalning bekräftad"
UPDATE deliveries
SET status = 'PAYMENT_CONFIRMED',
    updated_at = datetime('now')
WHERE order_id = (SELECT id FROM orders WHERE order_number = 'SN-MXF5G7TO-27R1');

-- Lägg till händelse i historiken
INSERT INTO delivery_events (id, delivery_id, status, title, description, location, created_at)
SELECT
  lower(hex(randomblob(16))),
  d.id,
  'PAYMENT_CONFIRMED',
  'Betalning bekräftad',
  'Din betalning har bekräftats.',
  NULL,
  datetime('now')
FROM deliveries d
JOIN orders o ON o.id = d.order_id
WHERE o.order_number = 'SN-MXF5G7TO-27R1';


-- ============================================
-- Status 3: Beställningen behandlas (PROCESSING)
-- ============================================
-- Uppdatera status till "Beställningen behandlas"
UPDATE deliveries
SET status = 'PROCESSING',
    updated_at = datetime('now')
WHERE order_id = (SELECT id FROM orders WHERE order_number = 'SN-MXF5G7TO-27R1');

-- Lägg till händelse i historiken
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
WHERE o.order_number = 'SN-MXF5G7TO-27R1';

-- Uppdatera orders-tabellen
UPDATE orders
SET status = 'PROCESSING',
    updated_at = datetime('now')
WHERE order_number = 'SN-MXF5G7TO-27R1';


-- ============================================
-- Status 4: Paketet har skickats (SHIPPED)
-- ============================================
-- Uppdatera status till "Paketet har skickats"
-- Uppdatera även transportör och spårningsnummer om det finns
UPDATE deliveries
SET status = 'SHIPPED',
    carrier = 'PostNord',
    tracking_number = '1234567890SE',
    tracking_url = 'https://tracking.postnord.com/tracking.html?id=1234567890SE',
    updated_at = datetime('now')
WHERE order_id = (SELECT id FROM orders WHERE order_number = 'SN-MXF5G7TO-27R1');

-- Lägg till händelse i historiken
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
WHERE o.order_number = 'SN-MXF5G7TO-27R1';

-- Uppdatera orders-tabellen (synkronisera)
UPDATE orders
SET status = 'SHIPPED',
    carrier = 'PostNord',
    tracking_number = '1234567890SE',
    tracking_url = 'https://tracking.postnord.com/tracking.html?id=1234567890SE',
    shipped_at = datetime('now'),
    updated_at = datetime('now')
WHERE order_number = 'SN-MXF5G7TO-27R1';


-- ============================================
-- Status 5: Levererat (DELIVERED)
-- ============================================
-- Uppdatera status till "Levererat"
UPDATE deliveries
SET status = 'DELIVERED',
    updated_at = datetime('now')
WHERE order_id = (SELECT id FROM orders WHERE order_number = 'SN-MXF5G7TO-27R1');

-- Lägg till händelse i historiken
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
WHERE o.order_number = 'SN-MXF5G7TO-27R1';

-- Uppdatera orders-tabellen
UPDATE orders
SET status = 'DELIVERED',
    delivered_at = datetime('now'),
    updated_at = datetime('now')
WHERE order_number = 'SN-MXF5G7TO-27R1';
