-- Leveransspårning: unika leveransnummer, status och historik
-- Kör mot Turso, t.ex.:
--   turso db shell <db-navn> < migrations/001_deliveries.sql

CREATE TABLE IF NOT EXISTS deliveries (
  id TEXT PRIMARY KEY,
  delivery_number TEXT UNIQUE NOT NULL,
  order_id TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'ORDER_RECEIVED',
  carrier TEXT,
  tracking_number TEXT,
  tracking_url TEXT,
  estimated_delivery TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS delivery_items (
  id TEXT PRIMARY KEY,
  delivery_id TEXT NOT NULL,
  order_item_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  name TEXT NOT NULL,
  image TEXT,
  price REAL NOT NULL,
  quantity INTEGER NOT NULL,
  FOREIGN KEY (delivery_id) REFERENCES deliveries(id) ON DELETE CASCADE,
  FOREIGN KEY (order_item_id) REFERENCES order_items(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS delivery_events (
  id TEXT PRIMARY KEY,
  delivery_id TEXT NOT NULL,
  status TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  location TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (delivery_id) REFERENCES deliveries(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_delivery_events_delivery ON delivery_events(delivery_id);
CREATE INDEX IF NOT EXISTS idx_deliveries_order ON deliveries(order_id);

-- Backfill: skapa en leverans för varje befintlig order som saknar en.
-- Leveransnummer genereras unikt per order.
INSERT INTO deliveries (id, delivery_number, order_id, status, carrier, tracking_number, tracking_url, estimated_delivery, created_at, updated_at)
SELECT
  lower(hex(randomblob(16))),
  'DLV-' || upper(substr(replace(o.id, '-', ''), 1, 12)),
  o.id,
  CASE
    WHEN o.status = 'CANCELLED' THEN 'CANCELLED'
    WHEN o.status = 'DELIVERED' THEN 'DELIVERED'
    WHEN o.status = 'SHIPPED' THEN 'SHIPPED'
    ELSE 'PROCESSING'
  END,
  o.carrier,
  o.tracking_number,
  o.tracking_url,
  o.estimated_delivery,
  o.created_at,
  datetime('now')
FROM orders o
WHERE NOT EXISTS (SELECT 1 FROM deliveries d WHERE d.order_id = o.id);

-- Koppla varje orderrad i order_items till rätt leverans.
INSERT INTO delivery_items (id, delivery_id, order_item_id, product_id, name, image, price, quantity)
SELECT
  lower(hex(randomblob(16))),
  d.id,
  oi.id,
  oi.product_id,
  oi.name,
  COALESCE(oi.image, (SELECT pi.url FROM product_images pi WHERE pi.product_id = oi.product_id ORDER BY pi.sort_order ASC LIMIT 1)),
  oi.price,
  oi.quantity
FROM order_items oi
JOIN deliveries d ON d.order_id = oi.order_id
WHERE NOT EXISTS (
  SELECT 1 FROM delivery_items di WHERE di.order_item_id = oi.id
);

-- Initiala historik-händelser för varje leverans.
INSERT INTO delivery_events (id, delivery_id, status, title, description, location, created_at)
SELECT lower(hex(randomblob(16))), d.id, 'ORDER_RECEIVED', 'Beställning mottagen',
       'Vi har tagit emot din beställning.', NULL, o.created_at
FROM deliveries d JOIN orders o ON o.id = d.order_id
WHERE NOT EXISTS (SELECT 1 FROM delivery_events e WHERE e.delivery_id = d.id AND e.status = 'ORDER_RECEIVED');

INSERT INTO delivery_events (id, delivery_id, status, title, description, location, created_at)
SELECT lower(hex(randomblob(16))), d.id, 'PAYMENT_CONFIRMED', 'Betalning bekräftad',
       'Din betalning har bekräftats.', NULL, o.created_at
FROM deliveries d JOIN orders o ON o.id = d.order_id
WHERE o.payment_status = 'PAID'
  AND NOT EXISTS (SELECT 1 FROM delivery_events e WHERE e.delivery_id = d.id AND e.status = 'PAYMENT_CONFIRMED');

INSERT INTO delivery_events (id, delivery_id, status, title, description, location, created_at)
SELECT lower(hex(randomblob(16))), d.id, 'PROCESSING', 'Beställningen behandlas',
       'Vi plockar och kontrollerar dina artiklar.', NULL, COALESCE(o.updated_at, o.created_at)
FROM deliveries d JOIN orders o ON o.id = d.order_id
WHERE d.status IN ('PROCESSING', 'SHIPPED', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED')
  AND NOT EXISTS (SELECT 1 FROM delivery_events e WHERE e.delivery_id = d.id AND e.status = 'PROCESSING');

INSERT INTO delivery_events (id, delivery_id, status, title, description, location, created_at)
SELECT lower(hex(randomblob(16))), d.id, 'SHIPPED', 'Paketet har skickats',
       CASE WHEN o.tracking_number IS NOT NULL THEN 'Spårningsnummer: ' || o.tracking_number ELSE NULL END,
       o.carrier, COALESCE(o.shipped_at, o.updated_at, o.created_at)
FROM deliveries d JOIN orders o ON o.id = d.order_id
WHERE d.status IN ('SHIPPED', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED')
  AND NOT EXISTS (SELECT 1 FROM delivery_events e WHERE e.delivery_id = d.id AND e.status = 'SHIPPED');

INSERT INTO delivery_events (id, delivery_id, status, title, description, location, created_at)
SELECT lower(hex(randomblob(16))), d.id, 'DELIVERED', 'Levererat',
       'Paketet har levererats till dig.', NULL, COALESCE(o.delivered_at, o.updated_at, o.created_at)
FROM deliveries d JOIN orders o ON o.id = d.order_id
WHERE d.status = 'DELIVERED'
  AND NOT EXISTS (SELECT 1 FROM delivery_events e WHERE e.delivery_id = d.id AND e.status = 'DELIVERED');
