import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Plus, Package, ShoppingCart, AlertCircle } from "lucide-react";

interface Product {
  id: string;
  name: string;
  description: string | null;
  price: number;
  category: string;
  image_url: string | null;
  quantity_available: number;
  unit: string;
  is_approved: boolean | null;
  is_active: boolean | null;
}

interface Order {
  id: string;
  total_amount: number;
  status: string;
  payment_method: string | null;
  payment_status: string | null;
  delivery_address: string | null;
  created_at: string;
  buyer_id: string | null;
  buyer_name?: string;
  buyer_phone?: string;
  items?: { product_name: string; quantity: number; price_at_purchase: number }[];
}

interface Profile {
  is_approved: boolean | null;
  full_name: string | null;
}

const categories = ["Vegetables", "Fruits", "Grains", "Dairy", "Spices", "Pulses", "Other"];

const FarmerDashboard = () => {
  const { user, role, loading } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [newProduct, setNewProduct] = useState({
    name: "",
    description: "",
    price: "",
    category: "",
    quantity_available: "",
    unit: "kg",
    image_url: "",
  });

  useEffect(() => {
    if (!loading && (!user || role !== "farmer")) {
      navigate("/");
      toast.error("Access denied. Farmers only.");
    }
  }, [user, role, loading, navigate]);

  useEffect(() => {
    if (user && role === "farmer") {
      fetchData();
    }
  }, [user, role]);

  const fetchData = async () => {
    setLoadingData(true);
    await Promise.all([fetchProfile(), fetchProducts(), fetchOrders()]);
    setLoadingData(false);
  };

  const fetchProfile = async () => {
    const { data } = await supabase
      .from("profiles")
      .select("is_approved, full_name")
      .eq("user_id", user!.id)
      .single();

    if (data) {
      setProfile(data);
    }
  };

  const fetchProducts = async () => {
    const { data } = await supabase
      .from("products")
      .select("*")
      .eq("farmer_id", user!.id)
      .order("created_at", { ascending: false });

    if (data) {
      setProducts(data);
    }
  };

  const fetchOrders = async () => {
    const { data } = await supabase
      .from("orders")
      .select("*")
      .eq("farmer_id", user!.id)
      .order("created_at", { ascending: false });

    if (data) {
      // Get buyer details
      const buyerIds = [...new Set(data.map((o) => o.buyer_id).filter(Boolean))];
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, full_name, phone")
        .in("user_id", buyerIds as string[]);

      const profileMap = new Map(
        profiles?.map((p) => [p.user_id, { name: p.full_name, phone: p.phone }]) || []
      );

      // Get order items
      const orderIds = data.map((o) => o.id);
      const { data: items } = await supabase
        .from("order_items")
        .select("order_id, product_name, quantity, price_at_purchase")
        .in("order_id", orderIds);

      const itemsMap = new Map<string, typeof items>();
      items?.forEach((item) => {
        const existing = itemsMap.get(item.order_id) || [];
        existing.push(item);
        itemsMap.set(item.order_id, existing);
      });

      setOrders(
        data.map((o) => ({
          ...o,
          buyer_name: profileMap.get(o.buyer_id || "")?.name || "Unknown",
          buyer_phone: profileMap.get(o.buyer_id || "")?.phone || "N/A",
          items: itemsMap.get(o.id) || [],
        }))
      );
    }
  };

  const handleAddProduct = async () => {
    if (!newProduct.name || !newProduct.price || !newProduct.category) {
      toast.error("Please fill in all required fields");
      return;
    }

    const { error } = await supabase.from("products").insert({
      farmer_id: user!.id,
      name: newProduct.name,
      description: newProduct.description || null,
      price: parseFloat(newProduct.price),
      category: newProduct.category,
      quantity_available: parseInt(newProduct.quantity_available) || 0,
      unit: newProduct.unit,
      image_url: newProduct.image_url || null,
      is_active: true,
      is_approved: false,
    });

    if (error) {
      toast.error("Failed to add product");
    } else {
      toast.success("Product added! Waiting for admin approval.");
      setIsAddDialogOpen(false);
      setNewProduct({
        name: "",
        description: "",
        price: "",
        category: "",
        quantity_available: "",
        unit: "kg",
        image_url: "",
      });
      fetchProducts();
    }
  };

  const updateOrderStatus = async (orderId: string, status: string) => {
    const { error } = await supabase
      .from("orders")
      .update({ status })
      .eq("id", orderId);

    if (error) {
      toast.error("Failed to update order status");
    } else {
      toast.success("Order status updated!");
      fetchOrders();
    }
  };

  if (loading || loadingData) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Loading...</p>
      </div>
    );
  }

  const isApproved = profile?.is_approved;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      <main className="flex-grow container mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold">Farmer Dashboard</h1>
          {!isApproved && (
            <Badge variant="secondary" className="flex items-center gap-1">
              <AlertCircle className="h-4 w-4" />
              Pending Approval
            </Badge>
          )}
        </div>

        {!isApproved && (
          <Card className="mb-6 border-yellow-500 bg-yellow-50">
            <CardContent className="p-4">
              <p className="text-yellow-800">
                Your farmer account is pending admin approval. You can add products, but they won't be visible to buyers until both your account and products are approved.
              </p>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">My Products</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{products.length}</div>
              <p className="text-xs text-muted-foreground">
                {products.filter((p) => p.is_approved).length} approved
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Orders Received</CardTitle>
              <ShoppingCart className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{orders.length}</div>
              <p className="text-xs text-muted-foreground">
                {orders.filter((o) => o.status === "placed").length} pending
              </p>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="products" className="space-y-4">
          <TabsList>
            <TabsTrigger value="products">My Products</TabsTrigger>
            <TabsTrigger value="orders">Orders</TabsTrigger>
          </TabsList>

          <TabsContent value="products" className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold">My Products</h2>
              <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="h-4 w-4 mr-2" /> Add Product
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-md">
                  <DialogHeader>
                    <DialogTitle>Add New Product</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="name">Product Name *</Label>
                      <Input
                        id="name"
                        value={newProduct.name}
                        onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                        placeholder="e.g., Fresh Tomatoes"
                      />
                    </div>
                    <div>
                      <Label htmlFor="category">Category *</Label>
                      <Select
                        value={newProduct.category}
                        onValueChange={(value) => setNewProduct({ ...newProduct, category: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                          {categories.map((cat) => (
                            <SelectItem key={cat} value={cat}>
                              {cat}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="price">Price (₹) *</Label>
                        <Input
                          id="price"
                          type="number"
                          value={newProduct.price}
                          onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })}
                          placeholder="100"
                        />
                      </div>
                      <div>
                        <Label htmlFor="unit">Unit</Label>
                        <Select
                          value={newProduct.unit}
                          onValueChange={(value) => setNewProduct({ ...newProduct, unit: value })}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="kg">per kg</SelectItem>
                            <SelectItem value="piece">per piece</SelectItem>
                            <SelectItem value="dozen">per dozen</SelectItem>
                            <SelectItem value="liter">per liter</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="quantity">Quantity Available</Label>
                      <Input
                        id="quantity"
                        type="number"
                        value={newProduct.quantity_available}
                        onChange={(e) => setNewProduct({ ...newProduct, quantity_available: e.target.value })}
                        placeholder="50"
                      />
                    </div>
                    <div>
                      <Label htmlFor="description">Description</Label>
                      <Textarea
                        id="description"
                        value={newProduct.description}
                        onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
                        placeholder="Describe your product..."
                      />
                    </div>
                    <div>
                      <Label htmlFor="image">Image URL</Label>
                      <Input
                        id="image"
                        value={newProduct.image_url}
                        onChange={(e) => setNewProduct({ ...newProduct, image_url: e.target.value })}
                        placeholder="https://..."
                      />
                    </div>
                    <Button onClick={handleAddProduct} className="w-full">
                      Add Product
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            {products.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center">
                  <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">No products yet. Add your first product!</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4">
                {products.map((product) => (
                  <Card key={product.id}>
                    <CardContent className="flex items-center justify-between p-4">
                      <div className="flex items-center gap-4">
                        {product.image_url && (
                          <img
                            src={product.image_url}
                            alt={product.name}
                            className="w-16 h-16 object-cover rounded"
                          />
                        )}
                        <div>
                          <p className="font-medium">{product.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {product.category} | {product.quantity_available} {product.unit} available
                          </p>
                          <p className="text-sm font-semibold text-primary">
                            ₹{product.price}/{product.unit}
                          </p>
                        </div>
                      </div>
                      <div>
                        {product.is_approved ? (
                          <Badge className="bg-green-500">Approved</Badge>
                        ) : !product.is_active ? (
                          <Badge variant="destructive">Rejected</Badge>
                        ) : (
                          <Badge variant="secondary">Pending Approval</Badge>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="orders" className="space-y-4">
            <h2 className="text-xl font-semibold">Orders Received</h2>
            {orders.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center">
                  <ShoppingCart className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">No orders received yet.</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4">
                {orders.map((order) => (
                  <Card key={order.id}>
                    <CardContent className="p-4">
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <p className="font-medium">Order #{order.id.slice(0, 8)}</p>
                          <p className="text-sm text-muted-foreground">
                            {new Date(order.created_at).toLocaleString()}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-primary">₹{order.total_amount}</p>
                          <Badge>{order.status}</Badge>
                        </div>
                      </div>

                      <div className="bg-muted p-3 rounded-lg mb-4">
                        <p className="text-sm font-medium">Buyer Details:</p>
                        <p className="text-sm">Name: {order.buyer_name}</p>
                        <p className="text-sm">Phone: {order.buyer_phone}</p>
                        <p className="text-sm">Address: {order.delivery_address || "N/A"}</p>
                        <p className="text-sm">Payment: {order.payment_method} ({order.payment_status})</p>
                      </div>

                      {order.items && order.items.length > 0 && (
                        <div className="mb-4">
                          <p className="text-sm font-medium mb-2">Items:</p>
                          {order.items.map((item, idx) => (
                            <p key={idx} className="text-sm text-muted-foreground">
                              {item.product_name} x{item.quantity} - ₹{item.price_at_purchase}
                            </p>
                          ))}
                        </div>
                      )}

                      <div className="flex gap-2">
                        <Select
                          value={order.status}
                          onValueChange={(value) => updateOrderStatus(order.id, value)}
                        >
                          <SelectTrigger className="w-40">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="placed">Placed</SelectItem>
                            <SelectItem value="confirmed">Confirmed</SelectItem>
                            <SelectItem value="packed">Packed</SelectItem>
                            <SelectItem value="shipped">Shipped</SelectItem>
                            <SelectItem value="delivered">Delivered</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </main>
      <Footer />
    </div>
  );
};

export default FarmerDashboard;
