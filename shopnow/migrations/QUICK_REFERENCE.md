# Snabbreferens - Leveransstatusuppdateringar i Turso Console

## Kör direkt i Turso Console

Här är de exakta SQL-kommandona du kan köra direkt i Turso SQL Console för att uppdatera leveransstatus.

### 1. Beställning mottagen
```sql
UPDATE deliveries
SET status = 'ORDER_RECEIVED', updated_at = datetime('now')
WHERE order_id = (SELECT id FROM orders WHERE order_number = 'SN-MXF5G7TO-27R1');

INSERT INTO delivery_events (id, delivery_id, status, title, description, location, created_at)
SELECT lower(hex(randomblob(16))), d.id, 'ORDER_RECEIVED', 'Beställning mottagen', 'Vi har tagit emot din beställning.', NULL, datetime('now')
FROM deliveries d JOIN orders o ON o.id = d.order_id
WHERE o.order_number = 'SN-MXF5G7TO-27R1';

UPDATE orders SET status = 'PROCESSING', updated_at = datetime('now')
WHERE order_number = 'SN-MXF5G7TO-27R1';
```

### 2. Betalning bekräftad
```sql
UPDATE deliveries
SET status = 'PAYMENT_CONFIRMED', updated_at = datetime('now')
WHERE order_id = (SELECT id FROM orders WHERE order_number = 'SN-MXF5G7TO-27R1');

INSERT INTO delivery_events (id, delivery_id, status, title, description, location, created_at)
SELECT lower(hex(randomblob(16))), d.id, 'PAYMENT_CONFIRMED', 'Betalning bekräftad', 'Din betalning har bekräftats.', NULL, datetime('now')
FROM deliveries d JOIN orders o ON o.id = d.order_id
WHERE o.order_number = 'SN-MXF5G7TO-27R1';
```

### 3. Beställningen behandlas
```sql
UPDATE deliveries
SET status = 'PROCESSING', updated_at = datetime('now')
WHERE order_id = (SELECT id FROM orders WHERE order_number = 'SN-MXF5G7TO-27R1');

INSERT INTO delivery_events (id, delivery_id, status, title, description, location, created_at)
SELECT lower(hex(randomblob(16))), d.id, 'PROCESSING', 'Beställningen behandlas', 'Vi plockar och kontrollerar dina artiklar.', NULL, datetime('now')
FROM deliveries d JOIN orders o ON o.id = d.order_id
WHERE o.order_number = 'SN-MXF5G7TO-27R1';

UPDATE orders SET status = 'PROCESSING', updated_at = datetime('now')
WHERE order_number = 'SN-MXF5G7TO-27R1';
```

### 4. Paketet har skickats
```sql
UPDATE deliveries
SET status = 'SHIPPED', carrier = 'PostNord', tracking_number = '1234567890SE', tracking_url = 'https://tracking.postnord.com/tracking.html?id=1234567890SE', updated_at = datetime('now')
WHERE order_id = (SELECT id FROM orders WHERE order_number = 'SN-MXF5G7TO-27R1');

INSERT INTO delivery_events (id, delivery_id, status, title, description, location, created_at)
SELECT lower(hex(randomblob(16))), d.id, 'SHIPPED', 'Paketet har skickats', 'Spårningsnummer: 1234567890SE', 'PostNord', datetime('now')
FROM deliveries d JOIN orders o ON o.id = d.order_id
WHERE o.order_number = 'SN-MXF5G7TO-27R1';

UPDATE orders SET status = 'SHIPPED', carrier = 'PostNord', tracking_number = '1234567890SE', tracking_url = 'https://tracking.postnord.com/tracking.html?id=1234567890SE', shipped_at = datetime('now'), updated_at = datetime('now')
WHERE order_number = 'SN-MXF5G7TO-27R1';
```

### 5. Levererat
```sql
UPDATE deliveries
SET status = 'DELIVERED', updated_at = datetime('now')
WHERE order_id = (SELECT id FROM orders WHERE order_number = 'SN-MXF5G7TO-27R1');

INSERT INTO delivery_events (id, delivery_id, status, title, description, location, created_at)
SELECT lower(hex(randomblob(16))), d.id, 'DELIVERED', 'Levererat', 'Paketet har levererats till dig.', NULL, datetime('now')
FROM deliveries d JOIN orders o ON o.id = d.order_id
WHERE o.order_number = 'SN-MXF5G7TO-27R1';

UPDATE orders SET status = 'DELIVERED', delivered_at = datetime('now'), updated_at = datetime('now')
WHERE order_number = 'SN-MXF5G7TO-27R1';
```

## Viktigt

- Ersätt `'SN-MXF5G7TO-27R1'` med det faktiska ordernumret
- För status 4 (SHIPPED), anpassa carrier, tracking_number och tracking_url
- Varje kommando uppdaterar automatiskt leveranshistoriken med datum och tid
- Statusen visas automatiskt på kundens sida "Mina beställningar"
