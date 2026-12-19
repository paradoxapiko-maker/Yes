# Uppdatera Leveransstatus i Turso SQL Console

Detta är en guide för att uppdatera leveransstatus för dina beställningar direkt i Turso SQL Console.

## Översikt

Systemet har **fem leveranssteg** som automatiskt synkroniseras med kundens "Mina beställningar"-sida:

1. **ORDER_RECEIVED** - Beställning mottagen
2. **PAYMENT_CONFIRMED** - Betalning bekräftad
3. **PROCESSING** - Beställningen behandlas
4. **SHIPPED** - Paketet har skickats
5. **DELIVERED** - Levererat

Varje statusändring:
- Uppdaterar leveransstatus i `deliveries`-tabellen
- Skapar en händelse med datum och tid i `delivery_events`-tabellen
- Synkroniserar med `orders`-tabellen
- Visas automatiskt på kundens sida via Turso

## Hur man använder skripten

### Steg 1: Öppna Turso SQL Console
```bash
turso db shell <ditt-databas-namn>
```

### Steg 2: Välj rätt skript
Beroende på vilken status du vill sätta, använd motsvarande fil:

| Status | Fil | Beskrivning |
|--------|-----|-------------|
| **Status 1** | `status_1_order_received.sql` | Beställning mottagen |
| **Status 2** | `status_2_payment_confirmed.sql` | Betalning bekräftad |
| **Status 3** | `status_3_processing.sql` | Beställningen behandlas |
| **Status 4** | `status_4_shipped.sql` | Paketet har skickats |
| **Status 5** | `status_5_delivered.sql` | Levererat |

### Steg 3: Redigera skriptet
Öppna den valda filen och ersätt:
- `'DITT-ORDERNUMMER'` med faktiskt ordernummer (t.ex. `'SN-MXF5G7TO-27R1'`)
- För Status 4 (SHIPPED), ersätt även:
  - `'PostNord'` med rätt transportör
  - `'DITT-SPÅRNINGSNUMMER'` med faktiskt spårningsnummer
  - Uppdatera tracking URL efter behov

### Steg 4: Kör skriptet
Kopiera och klistra in SQL-kommandona i Turso Console, eller använd:
```bash
turso db shell <ditt-databas-namn> < migrations/status_4_shipped.sql
```

## Exempel: Uppdatera till "Paketet har skickats"

**Innan:**
```sql
-- Originalfil: status_4_shipped.sql
WHERE o.order_number = 'DITT-ORDERNUMMER';
```

**Efter redigering:**
```sql
-- Uppdaterad för order SN-MXF5G7TO-27R1
WHERE o.order_number = 'SN-MXF5G7TO-27R1';
```

**För transportinformation:**
```sql
UPDATE deliveries
SET status = 'SHIPPED',
    carrier = 'PostNord',
    tracking_number = '1234567890SE',
    tracking_url = 'https://tracking.postnord.com/tracking.html?id=1234567890SE',
    updated_at = datetime('now')
WHERE order_id = (SELECT id FROM orders WHERE order_number = 'SN-MXF5G7TO-27R1');
```

## Verifiering

Varje skript innehåller en verifieringsfråga som körs automatiskt och visar:
- Ordernummer och leveransnummer
- Nuvarande status
- Transportör och spårningsinformation (för SHIPPED)
- Antal händelser i historiken
- Relevanta datum

## Viktiga detaljer

### Automatisk historik
Varje statusändring:
- Skapar automatiskt en rad i `delivery_events` med aktuellt datum/tid
- Skyddar mot dubbletter (kör inte samma status flera gånger)
- Synkroniserar med `orders`-tabellen för att hålla allt i sync

### Påverkan på andra system
- ✅ **Stripe påverkas INTE** - Dessa skript ändrar bara leveransstatus
- ✅ **Betalningsstatus är separat** - Hanteras via `payment_status` i orders
- ✅ **Kunden ser ändringarna direkt** - Alla uppdateringar visas på "Mina beställningar"

### Databasstruktur
Skripten arbetar med tre tabeller:
- `deliveries` - Huvudleveransinformation och aktuell status
- `delivery_events` - Komplett historik med alla statusändringar
- `orders` - Synkroniseras automatiskt för att matcha leveransstatus

## Vanliga frågor

**Q: Kan jag hoppa över ett steg?**
A: Ja, du kan sätta vilken status som helst när som helst. Systemet lägger bara till den nya händelsen.

**Q: Vad händer om jag kör samma status två gånger?**
A: Skriptet har skydd mot dubbletter - det skapar inte en ny händelse om statusen redan finns.

**Q: Måste jag uppdatera skripten i ordning?**
A: Nej, men det rekommenderas att följa det logiska flödet för bästa kundupplevelse.

**Q: Hur ser kunden dessa uppdateringar?**
A: Automatiskt via "Mina beställningar"-sidan som läser från Turso-databasen.

## Felsökning

### "Database Error" på webbsidan

Om du ser "Database Error" när du försöker visa "Mina beställningar":

**Orsak:** Detta är oftast ett frontend-problem, inte ett databasproblem. Felet uppstår när:
- Användaren inte är inloggad (saknar cookies)
- Databasen inte har någon leverans kopplad till användaren
- Det finns ett problem med databasanslutningen från applikationen

**Lösning:**
1. **Testa databasanslutningen först:**
   ```bash
   turso db shell piko1 < migrations/TEST_database_connection.sql
   ```

2. **Kontrollera att användaren är inloggad:**
   - Cookies `shopnow_user_id` eller `shopnow_customer_email` måste finnas
   - Testa att logga ut och logga in igen

3. **Verifiera att ordrar finns:**
   ```sql
   SELECT order_number, customer_email, status FROM orders LIMIT 5;
   ```

4. **Kontrollera att leveranser skapades:**
   ```sql
   SELECT COUNT(*) AS antal_leveranser FROM deliveries;
   ```

5. **Om deliveries är tom, kör migrationen:**
   ```bash
   turso db shell piko1 < migrations/001_deliveries.sql
   ```

### SQL-skripten fungerar inte

**Problem:** "no such table: orders"
- **Lösning:** Din databas saknar tables. Kontrollera att du kör mot rätt databas (piko1).

**Problem:** "UNIQUE constraint failed"
- **Lösning:** Leveransen finns redan. Detta är OK - skippa INSERT-kommandot.

**Problem:** "no such column"
- **Lösning:** Kör migrationsskriptet `001_deliveries.sql` först för att skapa alla kolumner.

## Support

Om du stöter på problem:
1. **Kör testskriptet:** `turso db shell piko1 < migrations/TEST_database_connection.sql`
2. Kontrollera att ordernumret är korrekt
3. Verifiera att ordern finns i databasen
4. Granska utdata från verifieringsfrågorna
5. Kontrollera att `deliveries`-tabellen har en rad för ordern
6. Se till att cookies finns (inloggad användare)

## Exempel på komplett arbetsflöde

```sql
-- 1. Beställning mottagen (kör status_1_order_received.sql)
-- 2. Betalning bekräftad (kör status_2_payment_confirmed.sql)
-- 3. Plockning påbörjad (kör status_3_processing.sql)
-- 4. Paket skickat (kör status_4_shipped.sql med spårningsnummer)
-- 5. Levererat (kör status_5_delivered.sql)
```

Varje steg loggas automatiskt med korrekt tidsstämpel och visas för kunden i realtid.
