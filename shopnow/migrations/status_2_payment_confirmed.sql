-- ============================================
-- STATUS 2: Betalning bekräftad (PAYMENT_CONFIRMED)
-- ============================================
-- Använd detta skript när betalningen har bekräftats
-- Ersätt 'DITT-ORDERNUMMER' med faktiskt ordernummer (t.ex. SN-MXF5G7TO-27R1)

-- Uppdatera leveransstatus
UPDATE deliveries
SET status = 'PAYMENT_CONFIRMED',
    updated_at = datetime('now')
WHERE order_id = (SELECT id FROM orders WHERE order_number = 'DITT-ORDERNUMMER');

-- Lägg till händelse i leveranshistoriken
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
WHERE o.order_number = 'DITT-ORDERNUMMER'
  AND NOT EXISTS (
    SELECT 1 FROM delivery_events e 
    WHERE e.delivery_id = d.id 
    AND e.status = 'PAYMENT_CONFIRMED'
  );

-- Synkronisera med orders-tabellen
UPDATE orders
SET payment_status = 'PAID',
    updated_at = datetime('now')
WHERE order_number = 'DITT-ORDERNUMMER';

-- Verifiera uppdateringen
SELECT 
  o.order_number,
  d.delivery_number,
  d.status AS leveransstatus,
  o.payment_status AS betalningsstatus,
  d.updated_at AS uppdaterad,
  COUNT(de.id) AS antal_händelser
FROM orders o
JOIN deliveries d ON d.order_id = o.id
LEFT JOIN delivery_events de ON de.delivery_id = d.id
WHERE o.order_number = 'DITT-ORDERNUMMER'
GROUP BY o.order_number, d.delivery_number, d.status, o.payment_status, d.updated_at;
