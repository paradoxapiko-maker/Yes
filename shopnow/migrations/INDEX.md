# Leveransstatus SQL-skript - Index

## 📚 Översikt över alla skript

### 🚀 Kom igång
| Fil | Beskrivning | Användning |
|-----|-------------|-----------|
| **SNABBSTART.md** | Steg-för-steg guide för nybörjare | Läs denna först! |
| **README_LEVERANSSTATUS.md** | Fullständig dokumentation | Komplett referens |

### 🔍 Diagnostik och verifiering
| Fil | Beskrivning | Kommando |
|-----|-------------|----------|
| **TEST_database_connection.sql** | Testa databas och struktur | `turso db shell piko1 < migrations/TEST_database_connection.sql` |
| **LISTA_alla_ordrar.sql** | Visa alla ordrar och deras status | `turso db shell piko1 < migrations/LISTA_alla_ordrar.sql` |

### ✏️ Statusuppdateringar (Huvudskript)
Använd dessa för att uppdatera leveransstatus. Ersätt `'DITT-ORDERNUMMER'` med faktiskt ordernummer.

| Fil | Status | Beskrivning |
|-----|--------|-------------|
| **status_1_order_received.sql** | ORDER_RECEIVED | Beställning mottagen |
| **status_2_payment_confirmed.sql** | PAYMENT_CONFIRMED | Betalning bekräftad |
| **status_3_processing.sql** | PROCESSING | Beställningen behandlas |
| **status_4_shipped.sql** | SHIPPED | Paketet har skickats |
| **status_5_delivered.sql** | DELIVERED | Levererat |

### 📋 Exempel
| Fil | Beskrivning |
|-----|-------------|
| **EXEMPEL_SN-MXF5G7TO-27R1.sql** | Konkret exempel för order SN-MXF5G7TO-27R1 |

### 🏗️ Migrationer (System)
| Fil | Beskrivning | När används |
|-----|-------------|------------|
| **001_deliveries.sql** | Skapa leveranstabeller och backfill | Första gången systemet sätts upp |
| **002_delivery_status_updates.sql** | Referens för alla statusar | Referensmaterial (använd status_X filer istället) |

## 🎯 Snabbkommandon

### Se alla ordrar
```bash
turso db shell piko1 < migrations/LISTA_alla_ordrar.sql
```

### Testa anslutning
```bash
turso db shell piko1 < migrations/TEST_database_connection.sql
```

### Uppdatera till "Paketet har skickats"
1. Redigera `status_4_shipped.sql`
2. Kör:
```bash
turso db shell piko1 < migrations/status_4_shipped.sql
```

## 📖 Arbetsflöde

### Första gången
1. Läs **SNABBSTART.md**
2. Kör **TEST_database_connection.sql**
3. Kör **LISTA_alla_ordrar.sql** för att se dina ordrar

### Uppdatera en leverans
1. Välj rätt status-fil (status_1 till status_5)
2. Öppna filen och ersätt `'DITT-ORDERNUMMER'`
3. För SHIPPED: uppdatera även transportör och spårningsnummer
4. Kör skriptet
5. Verifiera med **TEST_database_connection.sql**

### Felsökning
1. Kör **TEST_database_connection.sql**
2. Se **README_LEVERANSSTATUS.md** sektion "Felsökning"
3. Kontrollera att ordern finns med **LISTA_alla_ordrar.sql**

## 🔥 Exempel: Uppdatera order SN-MXF5G7TO-27R1

### Scenario: Markera som skickad med PostNord

**Steg 1:** Öppna `status_4_shipped.sql`

**Steg 2:** Redigera dessa rader:
```sql
-- Från:
WHERE o.order_number = 'DITT-ORDERNUMMER';

-- Till:
WHERE o.order_number = 'SN-MXF5G7TO-27R1';
```

```sql
-- Från:
tracking_number = 'DITT-SPÅRNINGSNUMMER',

-- Till:
tracking_number = '1234567890SE',
```

**Steg 3:** Spara och kör:
```bash
turso db shell piko1 < migrations/status_4_shipped.sql
```

**Alternativ:** Använd det färdiga exemplet:
```bash
turso db shell piko1 < migrations/EXEMPEL_SN-MXF5G7TO-27R1.sql
```

## ⚡ Tips

- **Använd status-filer i ordning** (1→2→3→4→5) för bästa kundupplevelse
- **Du kan hoppa över steg** - systemet hanterar det
- **Kör samma status två gånger är OK** - ingen dubblett skapas
- **Alltid verifiera** med TEST_database_connection.sql efter uppdatering
- **Kontrollera på webbsidan** att kunden ser ändringen

## 📞 Support

Vid problem, kontrollera:
1. ✅ Är du ansluten till rätt databas? (piko1)
2. ✅ Finns ordern? (kör LISTA_alla_ordrar.sql)
3. ✅ Är ordernumret rätt stavat?
4. ✅ Har du ersatt ALLA förekomster av 'DITT-ORDERNUMMER'?
5. ✅ För SHIPPED: har du uppdaterat spårningsnumret?

## 📂 Filstruktur

```
migrations/
├── INDEX.md                              ← Du är här!
├── SNABBSTART.md                         ← Start här
├── README_LEVERANSSTATUS.md              ← Fullständig dokumentation
│
├── TEST_database_connection.sql          ← Diagnostik
├── LISTA_alla_ordrar.sql                 ← Se alla ordrar
│
├── status_1_order_received.sql           ← Status 1
├── status_2_payment_confirmed.sql        ← Status 2
├── status_3_processing.sql               ← Status 3
├── status_4_shipped.sql                  ← Status 4
├── status_5_delivered.sql                ← Status 5
│
├── EXEMPEL_SN-MXF5G7TO-27R1.sql          ← Konkret exempel
│
├── 001_deliveries.sql                    ← System migration
└── 002_delivery_status_updates.sql       ← Referens
```

## 🎓 Lär dig mer

- **SNABBSTART.md** - Nybörjarvänlig guide
- **README_LEVERANSSTATUS.md** - Djupgående dokumentation
- **status_4_shipped.sql** - Exempel på ett välkommenterat skript
- Turso dokumentation: https://docs.turso.tech/

---

**Senast uppdaterad:** 2025
**Version:** 1.0
**Databas:** Turso (libSQL)
