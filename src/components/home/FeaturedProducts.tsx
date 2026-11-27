import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import ProductCard from "@/components/products/ProductCard";
import { ArrowRight } from "lucide-react";

const featuredProducts = [
  {
    id: "1",
    name: "Fresh Organic Tomatoes",
    price: 45,
    unit: "kg",
    image: "https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=400&q=80",
    farmer: "Ramesh Kumar",
    location: "Punjab",
    rating: 4.8,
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
  },
  {
    id: "3",
    name: "Farm Fresh Potatoes",
    price: 35,
    unit: "kg",
    image: "https://images.unsplash.com/photo-1518977676601-b53f82165bfa?w=400&q=80",
    farmer: "Suresh Singh",
    location: "Uttar Pradesh",
    rating: 4.7,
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
  },
];

const FeaturedProducts = () => {
  return (
    <section className="py-20 bg-gradient-nature">
      <div className="container mx-auto px-4">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-12">
          <div>
            <h2 className="font-display text-4xl font-bold text-foreground mb-2">
              Fresh From the Farm
            </h2>
            <p className="text-muted-foreground">
              Handpicked selection of fresh produce from verified farmers
            </p>
          </div>
          <Link to="/products">
            <Button variant="outline" className="group">
              View All Products
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {featuredProducts.map((product, index) => (
            <div
              key={product.id}
              className="animate-fade-up"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <ProductCard product={product} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturedProducts;
