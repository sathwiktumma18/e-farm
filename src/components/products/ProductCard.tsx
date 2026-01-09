import { forwardRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ShoppingCart, MapPin, Star } from "lucide-react";
import { Link } from "react-router-dom";
import { useCart } from "@/contexts/CartContext";

interface Product {
  id: string;
  name: string;
  price: number;
  unit: string;
  image: string;
  farmer: string;
  location: string;
  rating: number;
}

interface ProductCardProps {
  product: Product;
}

const ProductCard = forwardRef<HTMLDivElement, ProductCardProps>(
  ({ product }, ref) => {
    const { addToCart } = useCart();

    const handleAddToCart = () => {
      addToCart({
        id: product.id,
        name: product.name,
        price: product.price,
        unit: product.unit,
        image: product.image,
        farmer: product.farmer,
      });
    };

    return (
      <Card
        ref={ref}
        className="group overflow-hidden border-0 shadow-card hover:shadow-elevated transition-all duration-300 hover:-translate-y-1 bg-card"
      >
        <div className="relative aspect-square overflow-hidden">
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={(e) => {
              // Avoid broken tiles when external image URLs fail
              const img = e.currentTarget;
              if (!img.dataset.fallback) {
                img.dataset.fallback = "1";
                img.src = "/placeholder.svg";
              }
            }}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
          <div className="absolute top-3 right-3 flex items-center gap-1 bg-background/90 backdrop-blur-sm px-2 py-1 rounded-full">
            <Star className="w-3.5 h-3.5 fill-harvest text-harvest" />
            <span className="text-xs font-semibold">{product.rating}</span>
          </div>
        </div>
        <CardContent className="p-4 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1">
              <Link to={`/products/${product.id}`}>
                <h3 className="font-semibold text-foreground line-clamp-1 hover:text-primary transition-colors">
                  {product.name}
                </h3>
              </Link>
              <p className="text-sm text-muted-foreground">{product.farmer}</p>
            </div>
          </div>

          <div className="flex items-center gap-1 text-muted-foreground">
            <MapPin className="w-3.5 h-3.5" />
            <span className="text-xs">{product.location}</span>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-border">
            <div>
              <span className="font-display text-xl font-bold text-primary">
                ₹{product.price}
              </span>
              <span className="text-sm text-muted-foreground">
                /{product.unit}
              </span>
            </div>
            <Button
              variant="nature"
              size="sm"
              className="gap-1"
              onClick={handleAddToCart}
            >
              <ShoppingCart className="w-4 h-4" />
              Add
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }
);

ProductCard.displayName = "ProductCard";

export default ProductCard;
