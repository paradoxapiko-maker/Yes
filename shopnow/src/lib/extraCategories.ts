export interface ExtraMainCategory {
  id: string;
  name: string;
  slug: string;
  /** Befintlig kategori-slug som länkarna pekar mot (så inga 404-fel uppstår utan databasändringar) */
  targetSlug: string;
  subcategories: string[];
}

/*
 * Kompletterande huvudkategorier för kategorisidorna (enbart frontend).
 * Påverkar inte databasen eller befintliga API-routes.
 */
export const EXTRA_MAIN_CATEGORIES: ExtraMainCategory[] = [
  {
    id: "extra-damklader",
    name: "Damkläder",
    slug: "damklader",
    targetSlug: "klader",
    subcategories: ["Klänningar", "Toppar", "Blusar", "Stickat", "Byxor", "Ytterkläder"],
  },
  {
    id: "extra-herrklader",
    name: "Herrkläder",
    slug: "herrklader",
    targetSlug: "klader",
    subcategories: ["T-shirts", "Skjortor", "Hoodies", "Jeans", "Jackor"],
  },
  {
    id: "extra-skor",
    name: "Skor",
    slug: "skor",
    targetSlug: "klader",
    subcategories: ["Sneakers", "Stövlar", "Klackskor", "Sandaler", "Löparskor"],
  },
  {
    id: "extra-vaskor",
    name: "Väskor & Accessoarer",
    slug: "vaskor-accessoarer",
    targetSlug: "klader",
    subcategories: ["Handväskor", "Ryggsäckar", "Solglasögon", "Kepsar", "Bälten"],
  },
  {
    id: "extra-smycken",
    name: "Smycken & Klockor",
    slug: "smycken-klockor",
    targetSlug: "elektronik",
    subcategories: ["Halsband", "Örhängen", "Ringar", "Armband", "Klockor"],
  },
  {
    id: "extra-skonhet",
    name: "Skönhet & Hälsa",
    slug: "skonhet-halsa",
    targetSlug: "hem-kok",
    subcategories: ["Hudvård", "Smink", "Hårvård", "Parfym", "Skönhetsverktyg"],
  },
  {
    id: "extra-barn",
    name: "Barn & Baby",
    slug: "barn-baby",
    targetSlug: "klader",
    subcategories: ["Flickor", "Pojkar", "Babykläder", "Leksaker", "Skolväskor"],
  },
  {
    id: "extra-underklader",
    name: "Underkläder & Sovplagg",
    slug: "underklader-sovplagg",
    targetSlug: "klader",
    subcategories: ["Pyjamas", "Loungewear", "Strumpor", "Badkläder"],
  },
];
