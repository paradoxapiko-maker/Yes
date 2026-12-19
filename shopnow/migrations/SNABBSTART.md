# Snabbstart - Uppdatera Leveransstatus

## Steg-för-steg guide för att komma igång

### 1. Testa databasanslutningen
```bash
turso db shell piko1
```

Om du får en shell-prompt (`piko1>`) fungerar anslutningen. Skriv `.quit` för att avsluta.

### 2. Hitta dina ordrar
Kör detta skript för att se alla ordrar:
```bash
turso db shell piko1 < migrations/LISTA_alla_ordrar.sql
```

Detta visar:
- Alla ordernummer
- Kundnamn och email
- Nuvarande order- och leveransstatus
- Spårningsnummer (om det finns)

**Anteckna ordernumret** du vill uppdatera (t.ex. `SN-MXF5G7TO-27R1`)

### 3. Verifiera databasstrukturen
Kör testskriptet:
```bash
turso db shell piko1 < migrations/TEST_database_connection.sql
```

Detta kontrollerar:
- ✅ Att alla tabeller finns
- ✅ Att data finns i tabellerna
- ✅ Att leveranssystemet är korrekt konfigurerat

### 4. Uppdatera leveransstatus

#### Metod 1: Använd färdiga skript (Rekommenderas)
1. Öppna rätt status-fil (t.ex. `status_4_shipped.sql`)
2. Ersätt `'DITT-ORDERNUMMER'` med faktiskt ordernummer
3. För SHIPPED: uppdatera även transportör och spårningsnummer
4. Kör skriptet:
   ```bash
   turso db shell piko1 < migrations/status_4_shipped.sql
   ```

#### Metod 2: Direkt i Turso Console
1. Öppna Turso Console:
   ```bash
   turso db shell piko1
   ```

2. Kopiera och klistra in SQL från status-filen
3. Tryck Enter för att köra

#### Metod 3: Interaktivt (För testning)
Använd exempel-skriptet:
```bash
turso db shell piko1 < migrations/EXEMPEL_SN-MXF5G7TO-27R1.sql
```

### 5. Verifiera uppdateringen
Efter att ha kört ett status-skript, kör:
```sql
SELECT 
  o.order_number,
  d.status AS leveransstatus,
  d.carrier,
  d.tracking_number,
  d.updated_at
FROM orders o
JOIN deliveries d ON d.order_id = o.id
WHERE o.order_number = 'SN-MXF5G7TO-27R1';
```

Eller visa komplett historik:
```sql
SELECT 
  de.created_at,
  de.status,
  de.title,
  de.description
FROM orders o
JOIN deliveries d ON d.order_id = o.id
JOIN delivery_events de ON de.delivery_id = d.id
WHERE o.order_number = 'SN-MXF5G7TO-27R1'
ORDER BY de.created_at ASC;
```

### 6. Kontrollera på webbsidan
1. Gå till din shopnow-sida
2. Navigera till "Mina beställningar"
3. Kontrollera att den uppdaterade statusen visas

## Vanliga kommandon

### Öppna databas-shell
```bash
turso db shell piko1
```

### Kör SQL-fil
```bash
turso db shell piko1 < migrations/filnamn.sql
```

### Avsluta shell
```
.quit
```

eller `Ctrl+D`

### Lista alla databaser
```bash
turso db list
```

### Visa databasinfo
```bash
turso db show piko1
```

## Felsökning

### Problem: "Database Error" på webbsidan

**Orsaker:**
1. Användaren är inte inloggad
2. Inga leveranser finns för användaren
3. Databasanslutning från Next.js fungerar inte

**Lösningar:**
1. Kontrollera att du är inloggad på sidan
2. Kör migrationen: `turso db shell piko1 < migrations/001_deliveries.sql`
3. Verifiera att `.env` innehåller korrekta Turso-credentials:
   ```
   TURSO_DATABASE_URL=libsql://...
   TURSO_AUTH_TOKEN=eyJ...
   ```

### Problem: "no such table: orders"
**Lösning:** Du kör mot fel databas. Använd `piko1`:
```bash
turso db shell piko1
```

### Problem: "UNIQUE constraint failed"
**Orsak:** Leveransen finns redan.
**Lösning:** Detta är OK! Statusen dupliceras inte. Fortsätt med nästa status.

### Problem: Ingen order finns med det ordernumret
**Lösning:**
1. Lista alla ordrar: `turso db shell piko1 < migrations/LISTA_alla_ordrar.sql`
2. Hitta rätt ordernummer
3. Uppdatera skriptet med korrekt ordernummer

## Exempel: Komplett arbetsflöde

```bash
# 1. Lista ordrar
turso db shell piko1 < migrations/LISTA_alla_ordrar.sql

# 2. Öppna status_4_shipped.sql och ändra ordernummer till SN-ABC123

# 3. Kör uppdateringen
turso db shell piko1 < migrations/status_4_shipped.sql

# 4. Verifiera
turso db shell piko1 < migrations/TEST_database_connection.sql

# 5. Kontrollera på webbsidan
```

## Hjälp och support

- **README_LEVERANSSTATUS.md** - Fullständig dokumentation
- **TEST_database_connection.sql** - Diagnostik och verifiering
- **LISTA_alla_ordrar.sql** - Se alla ordrar
- **EXEMPEL_SN-MXF5G7TO-27R1.sql** - Konkret exempel att utgå från

För teknisk support, kontrollera:
1. Turso dashboard: https://turso.tech/app
2. Databaslogs
3. Next.js-logs: `npm run dev` output
