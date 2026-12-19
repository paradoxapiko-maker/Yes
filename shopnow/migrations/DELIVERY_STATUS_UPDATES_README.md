# Leveransstatusuppdateringar i Turso Console

Dessa SQL-skript gör det möjligt att uppdatera leveransstatus genom att ange ett ordernummer direkt i Turso SQL Console.

## Hur det fungerar

Systemet använder tre tabeller för leveransspårning:
- **deliveries** - Huvudtabell för leveransstatus
- **delivery_events** - Historik över alla statusändringar med datum och tid
- **orders** - Synkroniseras automatiskt för att visa status på "Mina beställningar"

## De fem leveransstegen

1. **ORDER_RECEIVED** - Beställning mottagen
2. **PAYMENT_CONFIRMED** - Betalning bekräftad
3. **PROCESSING** - Beställningen behandlas
4. **SHIPPED** - Paketet har skickats
5. **DELIVERED** - Levererat

## Användning i Turso Console

### Alternativ 1: Kör hela filen
```bash
turso db shell <ditt-databasnamn> < migrations/status_4_shipped.sql
```

### Alternativ 2: Kopiera och koga direkt i Console
Öppna filen för önskad status, kopiera SQL-koden och kör den direkt i Turso Console.

Ersätt `'SN-MXF5G7TO-27R1'` med det faktiska ordernumret du vill uppdatera.

## Exempel: Status "Paketet har skickats"

För att uppdatera till "Paketet har skickats" för ordernummer `SN-MXF5G7TO-27R1`:

```sql
-- Uppdatera deliveries-tabellen
UPDATE deliveries
SET status = 'SHIPPED',
    carrier = 'PostNord',
    tracking_number = '1234567890SE',
    tracking_url = 'https://tracking.postnord.com/tracking.html?id=1234567890SE',
    updated_at = datetime('now')
WHERE order_id = (SELECT id FROM orders WHERE order_number = 'SN-MXF5G7TO-27R1');

-- Lägg till händelse i delivery_events-historiken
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

-- Synkronisera med orders-tabellen
UPDATE orders
SET status = 'SHIPPED',
    carrier = 'PostNord',
    tracking_number = '1234567890SE',
    tracking_url = 'https://tracking.postnord.com/tracking.html?id=1234567890SE',
    shipped_at = datetime('now'),
    updated_at = datetime('now')
WHERE order_number = 'SN-MXF5G7TO-27R1';
```

## Filstruktur

- `002_delivery_status_updates.sql` - Komplett skript med alla fem statusar
- `status_1_order_received.sql` - Status 1: Beställning mottagen
- `status_2_payment_confirmed.sql` - Status 2: Betalning bekräftad
- `status_3_processing.sql` - Status 3: Beställningen behandlas
- `status_4_shipped.sql` - Status 4: Paketet har skickats
- `status_5_delivered.sql` - Status 5: Levererat

## Anpassning för status 4 (SHIPPED)

När du uppdaterar till "Paketet har skickats", anpassa följande fält:

- **carrier** - Transportör (t.ex. 'PostNord', 'DHL', 'Bring')
- **tracking_number** - Spårningsnummer
- **tracking_url** - URL till spårningssida

## Automatisk visning på "Mina beställningar"

Eftersom orders-tabellen synkroniseras automatiskt, kommer statusen att visas direkt på kundens sida "Mina beställningar" via befintlig Turso-koppling. Ingen extra kod behövs.

## Påverkan på Stripe

Dessa SQL-skript påverkar inte Stripe eller andra betalningsfunktioner. De uppdaterar bara leveransstatus och spårningsinformation.

## Säkerhet

- SQL-skriptet använder ordernummer för att identifiera order (inte Stripe ID)
- Endast leveransrelaterade fält uppdateras
- Betalningsstatus och Stripe-relaterade fält berörs inte
