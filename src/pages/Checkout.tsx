import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { 
  MapPin, 
  Phone, 
  CreditCard, 
  Banknote, 
  Smartphone, 
  Loader2,
  CheckCircle,
  ShoppingBag,
  ArrowLeft
} from "lucide-react";
import { Link } from "react-router-dom";

type PaymentMethod = "cod" | "upi" | "card";

const Checkout = () => {
  const navigate = useNavigate();
  const { items, totalPrice, clearCart } = useCart();
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [orderId, setOrderId] = useState<string>("");
  
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cod");
  const [formData, setFormData] = useState({
    address: "",
    phone: "",
    upiId: "",
  });

  const handlePlaceOrder = async () => {
    if (!user) {
      toast.error("Please sign in to place an order");
      navigate("/login");
      return;
    }

    if (!formData.address.trim()) {
      toast.error("Please enter delivery address");
      return;
    }

    if (!formData.phone.trim()) {
      toast.error("Please enter phone number");
      return;
    }

    if (paymentMethod === "upi" && !formData.upiId.trim()) {
      toast.error("Please enter UPI ID");
      return;
    }

    setIsLoading(true);

    try {
      const isValidUUID = (str: string) => {
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        return uuidRegex.test(str);
      };

      // Get product details including farmer_id for all cart items
      const productIds = items
        .map((item) => item.id)
        .filter((id) => isValidUUID(id));

      const { data: products, error: productsError } = await supabase
        .from("products")
        .select("id, farmer_id")
        .in("id", productIds);

      if (productsError) throw productsError;

      // Create a map of product_id to farmer_id
      const productFarmerMap = new Map<string, string>();
      products?.forEach((p) => {
        productFarmerMap.set(p.id, p.farmer_id);
      });

      // Group items by farmer_id
      const itemsByFarmer = new Map<string, typeof items>();
      items.forEach((item) => {
        const farmerId = productFarmerMap.get(item.id) || "unknown";
        if (!itemsByFarmer.has(farmerId)) {
          itemsByFarmer.set(farmerId, []);
        }
        itemsByFarmer.get(farmerId)!.push(item);
      });

      let lastOrderId = "";

      // Create separate orders for each farmer
      for (const [farmerId, farmerItems] of itemsByFarmer) {
        const orderTotal = farmerItems.reduce(
          (sum, item) => sum + item.price * item.quantity,
          0
        );

        const { data: order, error: orderError } = await supabase
          .from("orders")
          .insert({
            buyer_id: user.id,
            farmer_id: farmerId !== "unknown" ? farmerId : null,
            total_amount: orderTotal,
            delivery_address: formData.address,
            payment_method: paymentMethod,
            payment_status: paymentMethod === "cod" ? "pending" : "completed",
            status: "placed",
          })
          .select()
          .single();

        if (orderError) throw orderError;

        lastOrderId = order.id;

        const orderItems = farmerItems.map((item) => ({
          order_id: order.id,
          product_id: isValidUUID(item.id) ? item.id : null,
          product_name: item.name,
          quantity: item.quantity,
          price_at_purchase: item.price,
        }));

        const { error: itemsError } = await supabase
          .from("order_items")
          .insert(orderItems);

        if (itemsError) throw itemsError;
      }

      setOrderId(lastOrderId);
      setOrderPlaced(true);
      clearCart();
      toast.success("Order placed successfully!");
    } catch (error: any) {
      toast.error(error.message || "Failed to place order");
    } finally {
      setIsLoading(false);
    }
  };

  if (items.length === 0 && !orderPlaced) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="pt-24 pb-16">
          <div className="container mx-auto px-4">
            <div className="max-w-2xl mx-auto text-center py-16">
              <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-muted flex items-center justify-center">
                <ShoppingBag className="w-12 h-12 text-muted-foreground" />
              </div>
              <h1 className="font-display text-3xl font-bold text-foreground mb-4">
                Your cart is empty
              </h1>
              <p className="text-muted-foreground mb-8">
                Add some products to your cart before checkout.
              </p>
              <Link to="/products">
                <Button variant="hero" size="lg">
                  Browse Products
                </Button>
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (orderPlaced) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="pt-24 pb-16">
          <div className="container mx-auto px-4">
            <div className="max-w-2xl mx-auto text-center py-16">
              <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-primary/10 flex items-center justify-center">
                <CheckCircle className="w-12 h-12 text-primary" />
              </div>
              <h1 className="font-display text-3xl font-bold text-foreground mb-4">
                Order Placed Successfully!
              </h1>
              <p className="text-muted-foreground mb-2">
                Thank you for your order. Your order ID is:
              </p>
              <p className="font-mono text-lg font-semibold text-primary mb-8">
                {orderId.slice(0, 8).toUpperCase()}
              </p>
              <div className="space-y-4">
                <p className="text-muted-foreground">
                  {paymentMethod === "cod" 
                    ? "Please keep cash ready for payment on delivery."
                    : "Payment has been processed successfully."}
                </p>
                <Link to="/products">
                  <Button variant="hero" size="lg">
                    Continue Shopping
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="pt-24 pb-16">
        <div className="container mx-auto px-4">
          <Link 
            to="/cart" 
            className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Cart
          </Link>

          <div className="mb-8">
            <h1 className="font-display text-4xl font-bold text-foreground mb-2">
              Checkout
            </h1>
            <p className="text-muted-foreground">
              Complete your order details
            </p>
          </div>

          <div className="grid lg:grid-cols-3 gap-8">
            {/* Checkout Form */}
            <div className="lg:col-span-2 space-y-6">
              {/* Delivery Details */}
              <div className="bg-card rounded-xl p-6 shadow-card">
                <h2 className="font-display text-xl font-bold text-foreground mb-4">
                  Delivery Details
                </h2>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="address">Delivery Address</Label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-3 w-5 h-5 text-muted-foreground" />
                      <Input
                        id="address"
                        placeholder="Enter your full delivery address"
                        className="pl-10"
                        value={formData.address}
                        onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number</Label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                      <Input
                        id="phone"
                        type="tel"
                        placeholder="+91 XXXXX XXXXX"
                        className="pl-10"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Payment Method */}
              <div className="bg-card rounded-xl p-6 shadow-card">
                <h2 className="font-display text-xl font-bold text-foreground mb-4">
                  Payment Method
                </h2>
                <div className="grid gap-3">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("cod")}
                    className={`p-4 rounded-xl border-2 transition-all duration-300 flex items-center gap-4 ${
                      paymentMethod === "cod"
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/50"
                    }`}
                  >
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                      paymentMethod === "cod" ? "bg-primary text-primary-foreground" : "bg-muted"
                    }`}>
                      <Banknote className="w-6 h-6" />
                    </div>
                    <div className="text-left">
                      <h3 className="font-semibold text-foreground">Cash on Delivery</h3>
                      <p className="text-sm text-muted-foreground">Pay when you receive</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod("upi")}
                    className={`p-4 rounded-xl border-2 transition-all duration-300 flex items-center gap-4 ${
                      paymentMethod === "upi"
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/50"
                    }`}
                  >
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                      paymentMethod === "upi" ? "bg-primary text-primary-foreground" : "bg-muted"
                    }`}>
                      <Smartphone className="w-6 h-6" />
                    </div>
                    <div className="text-left">
                      <h3 className="font-semibold text-foreground">UPI Payment</h3>
                      <p className="text-sm text-muted-foreground">Pay via UPI apps</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod("card")}
                    className={`p-4 rounded-xl border-2 transition-all duration-300 flex items-center gap-4 ${
                      paymentMethod === "card"
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/50"
                    }`}
                  >
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                      paymentMethod === "card" ? "bg-primary text-primary-foreground" : "bg-muted"
                    }`}>
                      <CreditCard className="w-6 h-6" />
                    </div>
                    <div className="text-left">
                      <h3 className="font-semibold text-foreground">Card Payment</h3>
                      <p className="text-sm text-muted-foreground">Credit/Debit Card</p>
                    </div>
                  </button>
                </div>

                {paymentMethod === "upi" && (
                  <div className="mt-4 space-y-2">
                    <Label htmlFor="upiId">UPI ID</Label>
                    <Input
                      id="upiId"
                      placeholder="yourname@upi"
                      value={formData.upiId}
                      onChange={(e) => setFormData({ ...formData, upiId: e.target.value })}
                    />
                  </div>
                )}

                {paymentMethod === "card" && (
                  <div className="mt-4 p-4 bg-muted/50 rounded-lg">
                    <p className="text-sm text-muted-foreground text-center">
                      Card payment integration coming soon. Please use COD or UPI for now.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Order Summary */}
            <div className="lg:col-span-1">
              <div className="bg-card rounded-xl p-6 shadow-card sticky top-24">
                <h2 className="font-display text-xl font-bold text-foreground mb-4">
                  Order Summary
                </h2>
                
                <div className="space-y-3 mb-4 max-h-48 overflow-y-auto">
                  {items.map((item) => (
                    <div key={item.id} className="flex justify-between text-sm">
                      <span className="text-muted-foreground">
                        {item.name} x {item.quantity}
                      </span>
                      <span className="font-semibold">₹{item.price * item.quantity}</span>
                    </div>
                  ))}
                </div>

                <div className="border-t border-border pt-3 space-y-2 mb-6">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span className="font-semibold">₹{totalPrice}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Delivery</span>
                    <span className="font-semibold text-primary">Free</span>
                  </div>
                  <div className="border-t border-border pt-3 flex justify-between">
                    <span className="font-semibold">Total</span>
                    <span className="font-display text-2xl font-bold text-primary">
                      ₹{totalPrice}
                    </span>
                  </div>
                </div>

                <Button 
                  variant="hero" 
                  className="w-full" 
                  size="lg"
                  onClick={handlePlaceOrder}
                  disabled={isLoading || paymentMethod === "card"}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Placing Order...
                    </>
                  ) : (
                    `Place Order • ₹${totalPrice}`
                  )}
                </Button>

                <p className="text-xs text-muted-foreground text-center mt-4">
                  By placing this order, you agree to our Terms of Service
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Checkout;
