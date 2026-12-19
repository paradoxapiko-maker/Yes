-- ============================================
-- LISTA: Visa alla ordrar i databasen
-- ============================================
-- Använd detta för att hitta ordernummer att uppdatera

-- Visa alla ordrar med grundläggande information
SELECT 
  order_number AS ordernummer,
  customer_name AS kund,
  customer_email AS email,
  status AS orderstatus,
  payment_status AS betalningsstatus,
  total AS totalbelopp,
  carrier AS transportör,
  tracking_number AS spårningsnummer,
  created_at AS skapad,
  updated_at AS uppdaterad
FROM orders
ORDER BY created_at DESC;

-- Visa ordrar med deras leveransstatus
SELECT 
  o.order_number AS ordernummer,
  o.customer_name AS kund,
  o.total AS belopp,
  o.status AS orderstatus,
  d.delivery_number AS leveransnummer,
  d.status AS leveransstatus,
  d.tracking_number AS spårningsnummer,
  COUNT(de.id) AS antal_händelser,
  o.created_at AS beställd
FROM orders o
LEFT JOIN deliveries d ON d.order_id = o.id
LEFT JOIN delivery_events de ON de.delivery_id = d.id
GROUP BY o.id, o.order_number, o.customer_name, o.total, o.status, d.delivery_number, d.status, d.tracking_number, o.created_at
ORDER BY o.created_at DESC;

-- Statistik
SELECT 
  'Totalt antal ordrar' AS typ,
  COUNT(*) AS antal
FROM orders
UNION ALL
SELECT 
  'Ordrar med leverans' AS typ,
  COUNT(*) AS antal
FROM orders o
JOIN deliveries d ON d.order_id = o.id
UNION ALL
SELECT 
  'Leveranshändelser totalt' AS typ,
  COUNT(*) AS antal
FROM delivery_events;
