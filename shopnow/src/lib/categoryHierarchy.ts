/**
 * Category Hierarchy Configuration
 * 
 * Denna fil definierar hur kategorier organiseras i hierarki
 * med huvudkategorier och underkategorier.
 */

export interface CategoryGroup {
  id: string;
  name: string;
  slug: string;
  icon?: string;
  image?: string;
  subcategories: string[]; // Array av kategori-IDs som är underkategorier
}

/**
 * Definierar gruppering av kategorier
 * Uppdatera denna lista baserat på dina faktiska kategorier i databasen
 */
export const categoryHierarchy: CategoryGroup[] = [
  {
    id: "elektronik",
    name: "Elektronik",
    slug: "elektronik",
    icon: "Laptop",
    subcategories: [],
  },
  {
    id: "klader",
    name: "Kläder",
    slug: "klader",
    icon: "Shirt",
    subcategories: [],
  },
  {
    id: "hem-kok",
    name: "Hem & Kök",
    slug: "hem-kok",
    icon: "Home",
    subcategories: [],
  },
  {
    id: "sport",
    name: "Sport",
    slug: "sport",
    icon: "Dumbbell",
    subcategories: [],
  },
];

/**
 * Mappar databaskategorier till hierarki baserat på namnmönster eller tags
 * 
 * @param dbCategories - Kategorier från databasen
 * @returns Hierarkisk struktur med huvudkategorier och underkategorier
 */
export function buildCategoryHierarchy(
  dbCategories: Array<{ 
    id: string; 
    name: string; 
    slug: string; 
    icon?: string | null; 
    image?: string | null 
  }>
) {
  // Om vi har en enkel namnkonvention (t.ex. "Women > Tops"), använd det
  const hierarchyMap = new Map<string, { parent: string; children: Array<{ id: string; name: string; slug: string; icon?: string | null; image?: string | null }> }>();

  dbCategories.forEach((cat) => {
    // Försök dela upp på ">"
    const parts = cat.name.split(">").map((p) => p.trim());

    if (parts.length > 1) {
      // Hierarkisk namn
      const parentName = parts[0];
      const childName = parts.slice(1).join(" > ");

      if (!hierarchyMap.has(parentName)) {
        hierarchyMap.set(parentName, { parent: parentName, children: [] });
      }

      hierarchyMap
        .get(parentName)!
        .children.push({ id: cat.id, name: childName, slug: cat.slug, icon: cat.icon, image: cat.image });
    } else {
      // Ingen hierarki, behandla som huvudkategori
      if (!hierarchyMap.has(cat.name)) {
        hierarchyMap.set(cat.name, {
          parent: cat.name,
          children: [{ id: cat.id, name: cat.name, slug: cat.slug, icon: cat.icon, image: cat.image }],
        });
      }
    }
  });

  return hierarchyMap;
}

/**
 * Kanoniska huvudkategorier — samma namn och ordning som i databasen
 * (Elektronik, Kläder, Hem & Kök, Sport) så att kategorinamnen alltid
 * visas korrekt och enhetligt oavsett var sektionen återges.
 */
const CATEGORY_GROUP_BY_SLUG: Record<string, string> = {
  elektronik: "Elektronik",
  klader: "Kläder",
  "hem-kok": "Hem & Kök",
  sport: "Sport",
};

const CATEGORY_GROUP_ORDER = [
  "Elektronik",
  "Kläder",
  "Hem & Kök",
  "Sport",
  "Övrigt",
];

const CATEGORY_GROUP_ICONS: Record<string, string> = {
  Elektronik: "Laptop",
  Kläder: "Shirt",
  "Hem & Kök": "Home",
  Sport: "Dumbbell",
  Övrigt: "ShoppingBag",
};

/**
 * Grupperar kategorier automatiskt baserat på slug och namnmönster.
 * Kategorier med kända slug:ar (elektronik, klader, hem-kok, sport) hamnar
 * alltid i sin egen grupp med sitt rätta kategorinamn.
 *
 * Returnerar: Map<Huvudkategori, grupp med kategoribrickor>
 * Exempel: "Kläder" -> [{name: "Kläder", slug: "klader", ...}, ...]
 */
export function groupCategoriesByPattern(
  categories: Array<{
    id: string;
    name: string;
    slug: string;
    icon: string | null;
    image: string | null;
    sort_order?: number | null;
  }>
) {
  const groups = new Map<
    string,
    {
      name: string;
      icon?: string | null;
      image?: string | null;
      items: Array<{
        id: string;
        name: string;
        slug: string;
        icon: string | null;
        image: string | null;
      }>;
    }
  >();

  categories.forEach((cat) => {
    // Försök extrahera huvudkategori och megakategori från namn eller slug
    let mainGroup: string | null = null;
    let megacategoryName = cat.name;

    // Mönster 0: känd slug — alltid rätt huvudkategori med eget namn
    if (CATEGORY_GROUP_BY_SLUG[cat.slug]) {
      mainGroup = CATEGORY_GROUP_BY_SLUG[cat.slug];
    }
    // Mönster 1: "Main > Sub" (hierarkisk)
    else if (cat.name.includes(">")) {
      const parts = cat.name.split(">");
      mainGroup = parts[0].trim();

      // Ta bort eventuella extra nivåer för att få megakategorin (första undernivån)
      const subParts = parts.slice(1).join(" > ").split(">");
      megacategoryName = subParts[0].trim();
    }
    // Mönster 2: "Main - Sub" (alternativ hierarki)
    else if (cat.name.includes(" - ")) {
      const parts = cat.name.split(" - ");
      mainGroup = parts[0].trim();

      // Ta första undernivån som megakategori
      const subParts = parts.slice(1).join(" - ").split(" - ");
      megacategoryName = subParts[0].trim();
    }
    // Mönster 3: Kategorier med genre/keyword
    else if (
      cat.name.toLowerCase().includes("elektron") ||
      cat.name.toLowerCase().includes("tech")
    ) {
      mainGroup = "Elektronik";
    } else if (
      cat.name.toLowerCase().includes("kläder") ||
      cat.name.toLowerCase().includes("klader") ||
      cat.name.toLowerCase().includes("mode")
    ) {
      mainGroup = "Kläder";
    } else if (
      cat.name.toLowerCase().includes("hem") ||
      cat.name.toLowerCase().includes("home") ||
      cat.name.toLowerCase().includes("kök") ||
      cat.name.toLowerCase().includes("kok")
    ) {
      mainGroup = "Hem & Kök";
    } else if (
      cat.name.toLowerCase().includes("sport") ||
      cat.name.toLowerCase().includes("träning")
    ) {
      mainGroup = "Sport";
    }

    if (!mainGroup) mainGroup = "Övrigt";

    // Ikonnamn per huvudgrupp — samma namn som lagras i databasen
    const groupIcon = CATEGORY_GROUP_ICONS[mainGroup] ?? CATEGORY_GROUP_ICONS["Övrigt"];

    if (!groups.has(mainGroup)) {
      groups.set(mainGroup, {
        name: mainGroup,
        icon: groupIcon,
        items: [],
      });
    }

    // Lägg till megakategorin
    groups.get(mainGroup)!.items.push({
      id: cat.id,
      name: megacategoryName,
      slug: cat.slug,
      icon: cat.icon || groupIcon,
      image: cat.image,
    });
  });

  // Sortera grupperna i databasens ordning: Elektronik, Kläder, Hem & Kök, Sport
  const sortedGroups = new Map(
    Array.from(groups.entries()).sort((a, b) => {
      const aIndex = CATEGORY_GROUP_ORDER.indexOf(a[0]);
      const bIndex = CATEGORY_GROUP_ORDER.indexOf(b[0]);

      if (aIndex !== -1 && bIndex !== -1) return aIndex - bIndex;
      if (aIndex !== -1) return -1;
      if (bIndex !== -1) return 1;
      return a[0].localeCompare(b[0]);
    })
  );

  return sortedGroups;
}
