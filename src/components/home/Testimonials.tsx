import { Star, Quote } from "lucide-react";

const testimonials = [
  {
    id: 1,
    name: "Priya Sharma",
    role: "Regular Buyer",
    location: "Delhi",
    image: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&q=80",
    content: "E-Farm has transformed how I buy groceries. Fresh vegetables delivered right from the farm to my kitchen. The quality is unmatched!",
    rating: 5,
  },
  {
    id: 2,
    name: "Rajendra Patel",
    role: "Farmer",
    location: "Gujarat",
    image: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&q=80",
    content: "As a farmer, E-Farm has given me direct access to customers. No middlemen means better prices for my produce and fair earnings.",
    rating: 5,
  },
  {
    id: 3,
    name: "Meera Krishnan",
    role: "Restaurant Owner",
    location: "Chennai",
    image: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&q=80",
    content: "We source all our vegetables from E-Farm now. Consistent quality, reliable delivery, and we know exactly which farm our food comes from.",
    rating: 5,
  },
];

const Testimonials = () => {
  return (
    <section className="py-20 bg-primary/5">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="font-display text-4xl font-bold text-foreground mb-4">
            What People Say
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Hear from our community of farmers and buyers who trust E-Farm
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {testimonials.map((testimonial, index) => (
            <div
              key={testimonial.id}
              className="animate-fade-up bg-card rounded-2xl p-6 shadow-card relative"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <Quote className="absolute top-6 right-6 w-8 h-8 text-primary/10" />
              
              <div className="flex items-center gap-4 mb-4">
                <img
                  src={testimonial.image}
                  alt={testimonial.name}
                  className="w-14 h-14 rounded-full object-cover border-2 border-primary/20"
                />
                <div>
                  <h4 className="font-semibold text-foreground">{testimonial.name}</h4>
                  <p className="text-sm text-muted-foreground">{testimonial.role} • {testimonial.location}</p>
                </div>
              </div>
              
              <div className="flex gap-1 mb-3">
                {[...Array(testimonial.rating)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-harvest text-harvest" />
                ))}
              </div>
              
              <p className="text-muted-foreground leading-relaxed">
                "{testimonial.content}"
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Testimonials;
