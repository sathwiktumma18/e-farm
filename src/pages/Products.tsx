import { useState } from "react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import ProductCard from "@/components/products/ProductCard";
import Chatbot from "@/components/chat/Chatbot";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, SlidersHorizontal, X } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const allProducts = [
  {
    id: "1",
    name: "Fresh Organic Tomatoes",
    price: 45,
    unit: "kg",
    image: "https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=400&q=80",
    farmer: "Ramesh Kumar",
    location: "Punjab",
    rating: 4.8,
    category: "vegetables",
  },
  {
    id: "2",
    name: "Green Spinach Bundle",
    price: 30,
    unit: "bundle",
    image: "https://images.unsplash.com/photo-1576045057995-568f588f82fb?w=400&q=80",
    farmer: "Anita Devi",
    location: "Haryana",
    rating: 4.9,
    category: "vegetables",
  },
  {
    id: "3",
    name: "Farm Fresh Potatoes",
    price: 35,
    unit: "kg",
    image: "https://images.unsplash.com/photo-1518977676601-b53f82ber879?w=400&q=80",
    farmer: "Suresh Singh",
    location: "Uttar Pradesh",
    rating: 4.7,
    category: "vegetables",
  },
  {
    id: "4",
    name: "Organic Rice",
    price: 80,
    unit: "kg",
    image: "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&q=80",
    farmer: "Lakshmi Farms",
    location: "Tamil Nadu",
    rating: 4.9,
    category: "grains",
  },
  {
    id: "5",
    name: "Fresh Mangoes",
    price: 120,
    unit: "dozen",
    image: "https://images.unsplash.com/photo-1553279768-865429fa0078?w=400&q=80",
    farmer: "Ravi Orchards",
    location: "Maharashtra",
    rating: 4.8,
    category: "fruits",
  },
  {
    id: "6",
    name: "Organic Milk",
    price: 60,
    unit: "liter",
    image: "https://images.unsplash.com/photo-1563636619-e9143da7973b?w=400&q=80",
    farmer: "Green Pastures Dairy",
    location: "Gujarat",
    rating: 4.9,
    category: "dairy",
  },
  {
    id: "7",
    name: "Farm Eggs",
    price: 90,
    unit: "dozen",
    image: "https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?w=400&q=80",
    farmer: "Happy Hens Farm",
    location: "Karnataka",
    rating: 4.7,
    category: "poultry",
  },
  {
    id: "8",
    name: "Fresh Carrots",
    price: 40,
    unit: "kg",
    image: "https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?w=400&q=80",
    farmer: "Organic Valley",
    location: "Himachal Pradesh",
    rating: 4.6,
    category: "vegetables",
  },
];

const categories = ["all", "vegetables", "fruits", "grains", "dairy", "poultry"];
const locations = ["all", "Punjab", "Haryana", "Uttar Pradesh", "Tamil Nadu", "Maharashtra", "Gujarat", "Karnataka", "Himachal Pradesh"];

const Products = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedLocation, setSelectedLocation] = useState("all");
  const [sortBy, setSortBy] = useState("popular");
  const [showFilters, setShowFilters] = useState(false);

  const filteredProducts = allProducts.filter((product) => {
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.farmer.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "all" || product.category === selectedCategory;
    const matchesLocation = selectedLocation === "all" || product.location === selectedLocation;
    return matchesSearch && matchesCategory && matchesLocation;
  });

  const sortedProducts = [...filteredProducts].sort((a, b) => {
    if (sortBy === "price-low") return a.price - b.price;
    if (sortBy === "price-high") return b.price - a.price;
    if (sortBy === "rating") return b.rating - a.rating;
    return 0;
  });

  const clearFilters = () => {
    setSearchQuery("");
    setSelectedCategory("all");
    setSelectedLocation("all");
    setSortBy("popular");
  };

  const hasActiveFilters = searchQuery || selectedCategory !== "all" || selectedLocation !== "all";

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
              Showing {sortedProducts.length} products
            </p>
          </div>

          {/* Products Grid */}
          {sortedProducts.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {sortedProducts.map((product) => (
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
