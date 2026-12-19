-- ============================================
-- Uppdatera spårningsnummer och ordernummer via artikelnummer (sku)
-- Kör i Turso SQL Console för databasen: piko1
-- (Obs: tabellerna orders och order_items finns i piko1, inte i doxa)
-- Byt ut SPARNINGSNUMMER och ORDERNUMMER mot riktiga värden innan körning.
-- ============================================

UPDATE orders
SET
  tracking_number = 'SPARNINGSNUMMER',
  order_number = 'ORDERNUMMER'
WHERE id IN (
  SELECT order_id
  FROM order_items
  WHERE sku = 'DLV-MXF5G9XE-W7CA'
);

-- Verifiera
SELECT
  o.id,
  o.order_number,
  o.tracking_number,
  oi.sku
FROM orders o
JOIN order_items oi ON oi.order_id = o.id
WHERE oi.sku = 'DLV-MXF5G9XE-W7CA';
