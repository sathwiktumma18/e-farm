import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import ProductCard from "@/components/products/ProductCard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useCart } from "@/contexts/CartContext";
import { defaultProducts, ProductItem } from "@/data/defaultProducts";
import { supabase } from "@/integrations/supabase/client";
import {
  Star,
  MapPin,
  ShieldCheck,
  Truck,
  Leaf,
  Plus,
  Minus,
  ShoppingCart,
  Zap,
  ArrowLeft,
  Calendar,
  Clock,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";

const ProductDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const [product, setProduct] = useState<ProductItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [relatedProducts, setRelatedProducts] = useState<ProductItem[]>([]);

  useEffect(() => {
    window.scrollTo(0, 0);
    fetchProductDetails();
  }, [id]);

  const fetchProductDetails = async () => {
    setLoading(true);

    // 1. Check default products catalog first
    const foundInDefault = defaultProducts.find((p) => p.id === id);
    if (foundInDefault) {
      setProduct(foundInDefault);
      const related = defaultProducts
        .filter((p) => p.id !== foundInDefault.id && (p.category === foundInDefault.category || true))
        .slice(0, 4);
      setRelatedProducts(related);
      setLoading(false);
      return;
    }

    // 2. Query Supabase products if not in default catalog
    try {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("id", id)
        .maybeSingle();

      if (data && !error) {
        let farmerName = "Local Farmer";
        const { data: profile } = await supabase
          .from("profiles")
          .select("full_name")
          .eq("user_id", data.farmer_id)
          .maybeSingle();

        if (profile?.full_name) {
          farmerName = profile.full_name;
        }

        const adapted: ProductItem = {
          id: data.id,
          name: data.name,
          price: data.price,
          unit: data.unit || "kg",
          category: data.category?.toLowerCase() || "vegetables",
          image: data.image_url || "https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=800&q=80",
          farmer: farmerName,
          location: data.location || "India",
          rating: data.rating || 4.8,
          reviewsCount: 45,
          description: data.description || "Freshly harvested natural produce directly from verified farmers.",
          quantity_available: data.quantity_available || 50,
          shelfLife: "5-7 days",
          isOrganic: true,
        };
        setProduct(adapted);
      } else {
        // Fallback to first default product if ID completely unmatched
        setProduct(defaultProducts[0]);
      }
    } catch (err) {
      console.error("Error loading product detail:", err);
      setProduct(defaultProducts[0]);
    } finally {
      const related = defaultProducts.slice(0, 4);
      setRelatedProducts(related);
      setLoading(false);
    }
  };

  const handleAddToCart = () => {
    if (!product) return;
    for (let i = 0; i < quantity; i++) {
      addToCart({
        id: product.id,
        name: product.name,
        price: product.price,
        unit: product.unit,
        image: product.image,
        farmer: product.farmer,
      });
    }
  };

  const handleBuyNow = () => {
    if (!product) return;
    addToCart({
      id: product.id,
      name: product.name,
      price: product.price,
      unit: product.unit,
      image: product.image,
      farmer: product.farmer,
    });
    navigate("/checkout");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-32 text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading fresh product details...</p>
        </div>
        <Footer />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-32 text-center">
          <h1 className="text-3xl font-bold mb-4">Product Not Found</h1>
          <p className="text-muted-foreground mb-6">
            The requested produce item could not be found or is currently out of season.
          </p>
          <Link to="/products">
            <Button variant="default">Browse All Products</Button>
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="pt-24 pb-16">
        <div className="container mx-auto px-4">
          {/* Breadcrumb & Back */}
          <div className="mb-6 flex items-center justify-between">
            <Link
              to="/products"
              className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Products
            </Link>
            <div className="text-xs text-muted-foreground hidden sm:block">
              Home / Products / <span className="capitalize">{product.category}</span> /{" "}
              <span className="text-foreground font-medium">{product.name}</span>
            </div>
          </div>

          {/* Main Product Showcase */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14 bg-card rounded-2xl p-6 sm:p-8 shadow-card border border-border/50 mb-16">
            {/* Left: Image Container */}
            <div className="space-y-4">
              <div className="relative aspect-square rounded-2xl overflow-hidden bg-muted border border-border shadow-soft">
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                  onError={(e) => {
                    const img = e.currentTarget;
                    if (!img.dataset.fallback) {
                      img.dataset.fallback = "1";
                      img.src = "https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=800&q=80";
                    }
                  }}
                />
                <div className="absolute top-4 left-4 flex flex-col gap-2">
                  <Badge className="bg-primary text-primary-foreground font-semibold px-3 py-1 text-xs shadow-md">
                    <Leaf className="w-3.5 h-3.5 mr-1" />
                    100% Farm Fresh
                  </Badge>
                  {product.isOrganic && (
                    <Badge variant="secondary" className="font-medium text-xs backdrop-blur-md bg-background/80">
                      Certified Organic
                    </Badge>
                  )}
                </div>
              </div>

              {/* Guarantees Bar */}
              <div className="grid grid-cols-3 gap-3 pt-2">
                <div className="p-3 bg-muted/60 rounded-xl text-center">
                  <Truck className="w-5 h-5 mx-auto text-primary mb-1" />
                  <p className="text-[11px] font-semibold text-foreground">Fast Dispatch</p>
                  <p className="text-[10px] text-muted-foreground">Within 24 Hours</p>
                </div>
                <div className="p-3 bg-muted/60 rounded-xl text-center">
                  <ShieldCheck className="w-5 h-5 mx-auto text-primary mb-1" />
                  <p className="text-[11px] font-semibold text-foreground">Verified Farmer</p>
                  <p className="text-[10px] text-muted-foreground">Direct Sourcing</p>
                </div>
                <div className="p-3 bg-muted/60 rounded-xl text-center">
                  <RotateCcw className="w-5 h-5 mx-auto text-primary mb-1" />
                  <p className="text-[11px] font-semibold text-foreground">Easy Guarantee</p>
                  <p className="text-[10px] text-muted-foreground">Fresh or Replace</p>
                </div>
              </div>
            </div>

            {/* Right: Details & Purchase Actions */}
            <div className="flex flex-col justify-between space-y-6">
              <div>
                {/* Farmer & Location Meta */}
                <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                  <span className="font-semibold text-primary">{product.farmer}</span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-harvest" />
                    {product.location}
                  </span>
                </div>

                {/* Product Title */}
                <h1 className="font-display text-3xl sm:text-4xl font-bold text-foreground tracking-tight mb-3">
                  {product.name}
                </h1>

                {/* Rating & Reviews */}
                <div className="flex items-center gap-3 mb-5">
                  <div className="flex items-center gap-1 bg-harvest/15 text-harvest-dark px-2.5 py-1 rounded-full text-sm font-semibold">
                    <Star className="w-4 h-4 fill-harvest text-harvest" />
                    <span>{product.rating}</span>
                  </div>
                  <span className="text-sm text-muted-foreground">
                    ({product.reviewsCount || 120} verified customer reviews)
                  </span>
                </div>

                {/* Price Display */}
                <div className="p-4 bg-muted/40 rounded-xl border border-border/60 flex items-baseline gap-3 mb-6">
                  <span className="font-display text-4xl font-bold text-primary">
                    ₹{product.price}
                  </span>
                  <span className="text-muted-foreground font-medium text-lg">
                    per {product.unit}
                  </span>
                  <span className="text-xs text-muted-foreground line-through ml-2">
                    ₹{Math.round(product.price * 1.25)}
                  </span>
                  <Badge variant="outline" className="text-green-600 border-green-300 ml-auto text-xs">
                    Save 20% Direct Farm Price
                  </Badge>
                </div>

                {/* Description */}
                <p className="text-muted-foreground text-sm sm:text-base leading-relaxed mb-6">
                  {product.description}
                </p>

                {/* Quality Facts */}
                <div className="grid grid-cols-2 gap-3 text-xs mb-6">
                  <div className="flex items-center gap-2 p-2.5 rounded-lg bg-background border border-border">
                    <Clock className="w-4 h-4 text-primary shrink-0" />
                    <div>
                      <span className="font-medium text-foreground">Shelf Life: </span>
                      <span className="text-muted-foreground">{product.shelfLife || "5-7 days"}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 p-2.5 rounded-lg bg-background border border-border">
                    <Calendar className="w-4 h-4 text-primary shrink-0" />
                    <div>
                      <span className="font-medium text-foreground">Harvest: </span>
                      <span className="text-muted-foreground">{product.harvestDate || "Fresh this morning"}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Quantity Selector and CTA Buttons */}
              <div className="space-y-4 pt-4 border-t border-border">
                <div className="flex items-center gap-4">
                  <span className="text-sm font-medium text-foreground">Quantity ({product.unit}):</span>
                  <div className="flex items-center border border-border rounded-lg bg-background">
                    <button
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="p-2 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-12 text-center font-semibold text-sm">
                      {quantity}
                    </span>
                    <button
                      onClick={() => setQuantity((q) => q + 1)}
                      className="p-2 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                      aria-label="Increase quantity"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                  <span className="text-sm font-semibold text-primary ml-auto">
                    Total: ₹{product.price * quantity}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Button
                    variant="outline"
                    size="lg"
                    className="w-full gap-2 text-base font-semibold border-primary text-primary hover:bg-primary/10"
                    onClick={handleAddToCart}
                  >
                    <ShoppingCart className="w-5 h-5" />
                    Add to Cart
                  </Button>
                  <Button
                    variant="hero"
                    size="lg"
                    className="w-full gap-2 text-base font-semibold shadow-lg"
                    onClick={handleBuyNow}
                  >
                    <Zap className="w-5 h-5" />
                    Buy Now
                  </Button>
                </div>
              </div>
            </div>
          </div>

          {/* Related Products Section */}
          <div className="mt-12">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
                  You Might Also Like
                </h2>
                <p className="text-sm text-muted-foreground">
                  More fresh produce handpicked from local farms
                </p>
              </div>
              <Link to="/products">
                <Button variant="ghost" className="text-primary hover:underline">
                  View All &rarr;
                </Button>
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {relatedProducts.map((rel) => (
                <ProductCard
                  key={rel.id}
                  product={{
                    id: rel.id,
                    name: rel.name,
                    price: rel.price,
                    unit: rel.unit,
                    image: rel.image,
                    farmer: rel.farmer,
                    location: rel.location,
                    rating: rel.rating,
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default ProductDetail;
