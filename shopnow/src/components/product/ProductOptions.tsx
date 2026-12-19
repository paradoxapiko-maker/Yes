"use client";

import type { Product } from "@/types";
import AddToCartButton from "./AddToCartButton";

interface ProductOptionsProps {
  product: Product;
}

export default function ProductOptions({ product }: ProductOptionsProps) {
  return (
    <div className="mt-auto mb-6">
      <AddToCartButton product={product} />
    </div>
  );
}
