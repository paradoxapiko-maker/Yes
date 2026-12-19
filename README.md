# B2N - E-handel Projekt

Detta är workspace-roten för B2N e-handelsprojektet.

## Projektstruktur

```
B2N/
├── shopnow/           # Next.js e-handelsapplikation
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── ...
├── package.json       # Root workspace (proxy-skript)
└── README.md
```

## Snabbstart

### Utvecklingsläge
Från **rot-katalogen** (B2N):
```bash
npm run dev
```

Eller från **shopnow-mappen**:
```bash
cd shopnow
npm run dev
```

### Bygga projektet
```bash
npm run build
```

### Starta produktionsserver
```bash
npm start
```

### Linting
```bash
npm run lint
```

## URL:er
- **Lokal**: http://localhost:3000
- **Nätverk**: http://100.68.4.87:3000

## Viktigt!
Projektet finns i `shopnow/`-mappen. Root-nivåns `package.json` innehåller endast proxy-skript som kör kommandon i rätt katalog.

## Teknologi
- **Framework**: Next.js 16.5.0 (Turbopack)
- **Databas**: LibSQL/Turso
- **Styling**: Tailwind CSS
- **State Management**: Zustand
- **Bildhantering**: Next.js Image Optimization
