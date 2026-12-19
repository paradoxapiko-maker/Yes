import type { Category, Product } from "@/types";
import { buildHomeCircleTiles } from "@/lib/categoryTiles";
import CategoryCircles from "@/components/home/CategoryCircles";

interface CategoryGridProps {
  categories: Category[];
  products?: Product[];
}

/*
 * Kategoricirklar direkt under hero-sektionen, utformade som på SHEIN:
 * roterade organiska cirklar på #F0EEEC bakgrund med riktiga produktbilder,
 * etikett under, två rader som kan bläddras med pilar (dator) eller svepas (mobil).
 */
export default function CategoryGrid({
  categories,
  products = [],
}: CategoryGridProps) {
  const tiles = buildHomeCircleTiles(categories, products);
  if (tiles.length === 0) return null;

  return (
    <section className="bg-white" aria-label="Kategorier">
      <div className="max-w-[1440px] mx-auto px-0 sm:px-6 lg:px-10 py-1 sm:py-3">
        <CategoryCircles tiles={tiles} />
      </div>
    </section>
  );
}
