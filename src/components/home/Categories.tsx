import { Link } from "react-router-dom";
import { Carrot, Apple, Wheat, Milk, Egg, Leaf } from "lucide-react";

const categories = [
  { name: "Vegetables", icon: Carrot, count: 150, color: "from-green-500 to-emerald-600" },
  { name: "Fruits", icon: Apple, count: 89, color: "from-red-500 to-orange-500" },
  { name: "Grains", icon: Wheat, count: 45, color: "from-amber-500 to-yellow-600" },
  { name: "Dairy", icon: Milk, count: 32, color: "from-blue-400 to-cyan-500" },
  { name: "Poultry", icon: Egg, count: 28, color: "from-orange-400 to-amber-500" },
  { name: "Organic", icon: Leaf, count: 67, color: "from-emerald-500 to-teal-600" },
];

const Categories = () => {
  return (
    <section className="py-16 bg-muted/50">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="font-display text-3xl font-bold text-foreground mb-3">
            Shop by Category
          </h2>
          <p className="text-muted-foreground">
            Find exactly what you're looking for
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {categories.map((category, index) => (
            <Link
              key={category.name}
              to={`/products?category=${category.name.toLowerCase()}`}
              className="group animate-fade-up"
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <div className="bg-card rounded-2xl p-6 text-center shadow-soft hover:shadow-card transition-all duration-300 hover:-translate-y-1">
                <div className={`w-14 h-14 mx-auto rounded-xl bg-gradient-to-br ${category.color} flex items-center justify-center mb-3 group-hover:scale-110 transition-transform duration-300`}>
                  <category.icon className="w-7 h-7 text-white" />
                </div>
                <h3 className="font-semibold text-foreground mb-1">{category.name}</h3>
                <p className="text-xs text-muted-foreground">{category.count} products</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Categories;
