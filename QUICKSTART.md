# 🚀 Snabbstartsguide - B2N ShopNow

## Starta utvecklingsservern

Du har **3 olika sätt** att starta servern:

### Metod 1: Från root-katalogen (B2N) med npm ✅ REKOMMENDERAT
```bash
cd C:\Users\ngabu\B2N
npm run dev
```

### Metod 2: Med PowerShell-skript
```powershell
cd C:\Users\ngabu\B2N
.\dev.ps1
```

### Metod 3: Med Batch-skript (dubbelklicka eller kör i cmd)
```cmd
cd C:\Users\ngabu\B2N
dev.bat
```

### Metod 4: Direkt från shopnow-mappen
```bash
cd C:\Users\ngabu\B2N\shopnow
npm run dev
```

## 🌐 Öppna webbplatsen
När servern startat, öppna webbläsaren och gå till:
- **http://localhost:3000**

## ⚠️ Viktigt!
**Kör ALLTID `npm run dev` från någon av dessa kataloger:**
- ✅ `C:\Users\ngabu\B2N` (root - använder proxy-skript)
- ✅ `C:\Users\ngabu\B2N\shopnow` (projektmappen)

**Kör INTE från andra kataloger!**

## 🛠️ Andra kommandon

### Bygga för produktion
```bash
npm run build
```

### Starta produktionsserver
```bash
npm start
```

### Kör linting
```bash
npm run lint
```

## 📁 Projektstruktur
```
B2N/
├── shopnow/              ← Huvudprojektet (Next.js app)
│   ├── src/
│   ├── public/
│   └── package.json
├── package.json          ← Proxy-skript (omdirigerar till shopnow/)
├── dev.ps1              ← PowerShell launcher
├── dev.bat              ← Windows Batch launcher
└── README.md
```

## 🔧 Felsökning

### Fel: "Could not read package.json: Error: ENOENT"
**Orsak**: Du kör `npm run dev` från fel katalog.

**Lösning**: 
```bash
# Navigera till rätt katalog först
cd C:\Users\ngabu\B2N

# Eller
cd C:\Users\ngabu\B2N\shopnow
```

### Port 3000 redan använd
**Lösning**: 
```bash
# Hitta processen
netstat -ano | findstr :3000

# Stoppa processen (ersätt PID med rätt nummer)
taskkill /PID <PID> /F
```

## ✅ Testa att allt fungerar

### 1. Startsida
http://localhost:3000

### 2. Produktsida
http://localhost:3000/products

### 3. Kundvagn
http://localhost:3000/cart

### 4. API Test
http://localhost:3000/api/products

## 📝 Senaste ändringar
- ✅ Fixat "Lägg i kundvagn"-funktionalitet
- ✅ Varianthantering (färg/storlek) fungerar korrekt
- ✅ Skapad proxy package.json i root för enklare start
- ✅ Lagt till launcher-skript (dev.ps1, dev.bat)
