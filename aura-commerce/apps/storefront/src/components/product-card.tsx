import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

export interface ProductCardProps {
  id: string;
  name: string;
  description?: string;
  price: number;
  images: string[];
  vendorName?: string;
  stock: number;
}

export function ProductCard({
  id,
  name,
  description,
  price,
  images,
  vendorName,
  stock,
}: ProductCardProps) {
  const isOutOfStock = stock === 0;

  return (
    <Link href={`/products/${id}`}>
      <div className="group relative border rounded-lg overflow-hidden transition-all hover:shadow-lg">
        <div className="aspect-square relative bg-muted">
          {images[0] ? (
            <Image
              src={images[0]}
              alt={name}
              fill
              className="object-cover group-hover:scale-105 transition-transform"
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            />
          ) : (
            <div className="flex items-center justify-center h-full text-muted-foreground">
              No Image
            </div>
          )}
          {isOutOfStock && (
            <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
              <span className="text-white font-semibold">Out of Stock</span>
            </div>
          )}
        </div>
        
        <div className="p-4 space-y-2">
          <h3 className="font-semibold text-lg line-clamp-1">{name}</h3>
          {description && (
            <p className="text-sm text-muted-foreground line-clamp-2">
              {description}
            </p>
          )}
          {vendorName && (
            <p className="text-xs text-muted-foreground">by {vendorName}</p>
          )}
          <div className="flex items-center justify-between pt-2">
            <span className="text-lg font-bold">${Number(price).toFixed(2)}</span>
            <button
              disabled={isOutOfStock}
              className={cn(
                "px-4 py-2 rounded-md text-sm font-medium transition-colors",
                isOutOfStock
                  ? "bg-muted text-muted-foreground cursor-not-allowed"
                  : "bg-primary text-primary-foreground hover:bg-primary/90"
              )}
            >
              {isOutOfStock ? "Sold Out" : "Add to Cart"}
            </button>
          </div>
        </div>
      </div>
    </Link>
  );
}
