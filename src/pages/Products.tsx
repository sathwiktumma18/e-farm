import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import ProductCard from "@/components/products/ProductCard";
import Chatbot from "@/components/chat/Chatbot";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, SlidersHorizontal, X, Loader2 } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { defaultProducts } from "@/data/defaultProducts";

interface ProductData {
  id: string;
  name: string;
  price: number;
  unit: string;
  image_url: string | null;
  location: string | null;
  rating: number | null;
  category: string;
  farmer_id: string;
  farmer_name?: string;
}

const categories = ["all", "vegetables", "fruits", "grains", "dairy", "poultry", "organic"];

const Products = () => {
  const [searchParams] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedLocation, setSelectedLocation] = useState("all");
  const [sortBy, setSortBy] = useState("popular");
  const [showFilters, setShowFilters] = useState(false);
  const [products, setProducts] = useState<ProductData[]>([]);
  const [locations, setLocations] = useState<string[]>(["all"]);
  const [loading, setLoading] = useState(true);

  // Set initial category from URL params
  useEffect(() => {
    const categoryParam = searchParams.get("category");
    if (categoryParam && categories.includes(categoryParam)) {
      setSelectedCategory(categoryParam);
    }
  }, [searchParams]);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    setLoading(true);

    const fallbackList: ProductData[] = defaultProducts.map((p) => ({
      id: p.id,
      name: p.name,
      price: p.price,
      unit: p.unit,
      image_url: p.image,
      location: p.location,
      rating: p.rating,
      category: p.category.toLowerCase(),
      farmer_id: "default-farmer",
      farmer_name: p.farmer,
    }));

    try {
      // Fetch approved and active products from Supabase
      const { data: productsData, error } = await supabase
        .from("products")
        .select("*")
        .eq("is_approved", true)
        .eq("is_active", true);

      if (!error && productsData && productsData.length > 0) {
        // Get farmer names
        const farmerIds = [...new Set(productsData.map((p) => p.farmer_id))];
        const { data: profiles } = await supabase
          .from("profiles")
          .select("user_id, full_name")
          .in("user_id", farmerIds);

        const profileMap = new Map(profiles?.map((p) => [p.user_id, p.full_name]) || []);

        const enrichedSupabase: ProductData[] = productsData.map((p) => ({
          ...p,
          category: (p.category || "vegetables").toLowerCase(),
          farmer_name: profileMap.get(p.farmer_id) || "Local Farmer",
        }));

        // Merge supabase products with curated catalog (Supabase first)
        const combined = [...enrichedSupabase];
        const existingNames = new Set(enrichedSupabase.map((p) => p.name.toLowerCase()));
        for (const fb of fallbackList) {
          if (!existingNames.has(fb.name.toLowerCase())) {
            combined.push(fb);
          }
        }

        setProducts(combined);
        const uniqueLocations = [
          ...new Set(combined.map((p) => p.location).filter(Boolean) as string[]),
        ];
        setLocations(["all", ...uniqueLocations]);
      } else {
        setProducts(fallbackList);
        const uniqueLocations = [
          ...new Set(fallbackList.map((p) => p.location).filter(Boolean) as string[]),
        ];
        setLocations(["all", ...uniqueLocations]);
      }
    } catch (err) {
      console.error("Error fetching products:", err);
      setProducts(fallbackList);
      const uniqueLocations = [
        ...new Set(fallbackList.map((p) => p.location).filter(Boolean) as string[]),
      ];
      setLocations(["all", ...uniqueLocations]);
    } finally {
      setLoading(false);
    }
  };

  const filteredProducts = products.filter((product) => {
    const matchesSearch =
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (product.farmer_name?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false);
    const matchesCategory =
      selectedCategory === "all" ||
      product.category?.toLowerCase() === selectedCategory.toLowerCase();
    const matchesLocation =
      selectedLocation === "all" || product.location === selectedLocation;
    return matchesSearch && matchesCategory && matchesLocation;
  });

  const sortedProducts = [...filteredProducts].sort((a, b) => {
    if (sortBy === "price-low") return a.price - b.price;
    if (sortBy === "price-high") return b.price - a.price;
    if (sortBy === "rating") return (b.rating || 0) - (a.rating || 0);
    return 0;
  });

  const clearFilters = () => {
    setSearchQuery("");
    setSelectedCategory("all");
    setSelectedLocation("all");
    setSortBy("popular");
  };

  const hasActiveFilters = searchQuery || selectedCategory !== "all" || selectedLocation !== "all";

  // Transform product data to match ProductCard interface
  const displayProducts = sortedProducts.map(p => ({
    id: p.id,
    name: p.name,
    price: p.price,
    unit: p.unit,
    image: p.image_url || "https://images.unsplash.com/photo-1560493676-04071c5f467b?w=400&q=80",
    farmer: p.farmer_name || "Local Farmer",
    location: p.location || "India",
    rating: p.rating || 4.5,
  }));

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="pt-24 pb-16">
        <div className="container mx-auto px-4">
          {/* Page Header */}
          <div className="mb-8">
            <h1 className="font-display text-4xl font-bold text-foreground mb-2">
              Fresh Farm Products
            </h1>
            <p className="text-muted-foreground">
              Browse through our selection of fresh, organic produce from local farmers
            </p>
          </div>

          {/* Search and Filters */}
          <div className="mb-8 space-y-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="Search products or farmers..."
                  className="pl-10"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <Button
                variant="outline"
                className="sm:hidden"
                onClick={() => setShowFilters(!showFilters)}
              >
                <SlidersHorizontal className="w-4 h-4 mr-2" />
                Filters
              </Button>
            </div>

            <div className={`flex flex-wrap gap-4 ${showFilters ? "" : "hidden sm:flex"}`}>
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat.charAt(0).toUpperCase() + cat.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={selectedLocation} onValueChange={setSelectedLocation}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Location" />
                </SelectTrigger>
                <SelectContent>
                  {locations.map((loc) => (
                    <SelectItem key={loc} value={loc}>
                      {loc === "all" ? "All Locations" : loc}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="popular">Popular</SelectItem>
                  <SelectItem value="price-low">Price: Low to High</SelectItem>
                  <SelectItem value="price-high">Price: High to Low</SelectItem>
                  <SelectItem value="rating">Top Rated</SelectItem>
                </SelectContent>
              </Select>

              {hasActiveFilters && (
                <Button variant="ghost" size="sm" onClick={clearFilters}>
                  <X className="w-4 h-4 mr-1" />
                  Clear filters
                </Button>
              )}
            </div>
          </div>

          {/* Results */}
          <div className="mb-4">
            <p className="text-sm text-muted-foreground">
              Showing {displayProducts.length} products
            </p>
          </div>

          {/* Products Grid */}
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : displayProducts.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {displayProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <p className="text-lg text-muted-foreground mb-4">
                No products found matching your criteria
              </p>
              <Button variant="outline" onClick={clearFilters}>
                Clear all filters
              </Button>
            </div>
          )}
        </div>
      </main>
      <Footer />
      <Chatbot />
    </div>
  );
};

export default Products;
