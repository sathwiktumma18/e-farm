import { useState, useEffect, useMemo } from "react";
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
import { Plus, Package, ShoppingCart, AlertCircle, TrendingUp, IndianRupee, BarChart3, Clock } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, Legend } from "recharts";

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

const CHART_COLORS = ["hsl(var(--primary))", "hsl(var(--secondary))", "hsl(142, 76%, 36%)", "hsl(38, 92%, 50%)", "hsl(291, 64%, 42%)", "hsl(200, 74%, 46%)", "hsl(0, 72%, 51%)"];

const getStatusColor = (status: string) => {
  switch (status) {
    case "placed": return "bg-yellow-500";
    case "confirmed": return "bg-blue-500";
    case "packed": return "bg-purple-500";
    case "shipped": return "bg-orange-500";
    case "delivered": return "bg-green-500";
    default: return "bg-gray-500";
  }
};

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

  // Route protection handled inline below - no useEffect redirect needed

  useEffect(() => {
    if (user && role === "farmer") {
      fetchData();

      // Subscribe to real-time order notifications
      const channel = supabase
        .channel('farmer-orders')
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'orders',
            filter: `farmer_id=eq.${user.id}`
          },
          (payload) => {
            console.log('New order received:', payload);
            const newOrder = payload.new as any;
            toast.success(`🎉 New order received! ₹${newOrder.total_amount}`, {
              description: `Order #${newOrder.id.slice(0, 8)} has been placed.`,
              duration: 8000,
            });
            // Refresh orders to get full details
            fetchOrders();
          }
        )
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'orders',
            filter: `farmer_id=eq.${user.id}`
          },
          () => {
            // Silently refresh orders on updates
            fetchOrders();
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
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

    // Input validation
    const price = parseFloat(newProduct.price);
    if (isNaN(price) || price <= 0) {
      toast.error("Price must be greater than 0");
      return;
    }

    const quantity = parseInt(newProduct.quantity_available) || 0;
    if (quantity < 0) {
      toast.error("Quantity cannot be negative");
      return;
    }

    if (newProduct.name.length > 200) {
      toast.error("Product name must be less than 200 characters");
      return;
    }

    if (newProduct.description && newProduct.description.length > 2000) {
      toast.error("Description must be less than 2000 characters");
      return;
    }

    if (!categories.includes(newProduct.category)) {
      toast.error("Please select a valid category");
      return;
    }

    const { error } = await supabase.from("products").insert({
      farmer_id: user!.id,
      name: newProduct.name.trim(),
      description: newProduct.description?.trim() || null,
      price: price,
      category: newProduct.category,
      quantity_available: quantity,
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

  // Calculate analytics data
  const analytics = useMemo(() => {
    const totalRevenue = orders.filter(o => o.status === "delivered").reduce((sum, o) => sum + o.total_amount, 0);
    const pendingRevenue = orders.filter(o => o.status !== "delivered").reduce((sum, o) => sum + o.total_amount, 0);
    const pendingOrders = orders.filter(o => o.status === "placed").length;
    const deliveredOrders = orders.filter(o => o.status === "delivered").length;

    // Monthly revenue for last 6 months
    const monthlyRevenue: { month: string; revenue: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      const monthName = date.toLocaleString("default", { month: "short" });
      const monthOrders = orders.filter(o => {
        const orderDate = new Date(o.created_at);
        return orderDate.getMonth() === date.getMonth() && orderDate.getFullYear() === date.getFullYear();
      });
      monthlyRevenue.push({
        month: monthName,
        revenue: monthOrders.reduce((sum, o) => sum + o.total_amount, 0)
      });
    }

    // Order status distribution
    const statusCounts = orders.reduce((acc, o) => {
      acc[o.status] = (acc[o.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    const statusData = Object.entries(statusCounts).map(([status, count]) => ({ name: status, value: count }));

    // Category-wise sales
    const categorySales: Record<string, number> = {};
    orders.forEach(order => {
      order.items?.forEach(item => {
        const product = products.find(p => p.name === item.product_name);
        const category = product?.category || "Other";
        categorySales[category] = (categorySales[category] || 0) + item.price_at_purchase * item.quantity;
      });
    });
    const categoryData = Object.entries(categorySales).map(([category, sales]) => ({ category, sales }));

    // Top selling products
    const productSales: Record<string, { quantity: number; revenue: number }> = {};
    orders.forEach(order => {
      order.items?.forEach(item => {
        if (!productSales[item.product_name]) {
          productSales[item.product_name] = { quantity: 0, revenue: 0 };
        }
        productSales[item.product_name].quantity += item.quantity;
        productSales[item.product_name].revenue += item.price_at_purchase * item.quantity;
      });
    });
    const topProducts = Object.entries(productSales)
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    return { totalRevenue, pendingRevenue, pendingOrders, deliveredOrders, monthlyRevenue, statusData, categoryData, topProducts };
  }, [orders, products]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Loading...</p>
      </div>
    );
  }

  // Early return for unauthorized access - prevents UI flash
  if (!user || role !== "farmer") {
    navigate("/");
    toast.error("Access denied. Farmers only.");
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Redirecting...</p>
      </div>
    );
  }

  if (loadingData) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Loading dashboard...</p>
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

        {/* Enhanced Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
              <IndianRupee className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">₹{analytics.totalRevenue.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">From delivered orders</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Pending Revenue</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-500">₹{analytics.pendingRevenue.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">Orders in progress</p>
            </CardContent>
          </Card>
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
              <CardTitle className="text-sm font-medium">Orders</CardTitle>
              <ShoppingCart className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{orders.length}</div>
              <p className="text-xs text-muted-foreground">
                {analytics.pendingOrders} pending · {analytics.deliveredOrders} delivered
              </p>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="analytics" className="space-y-4">
          <TabsList>
            <TabsTrigger value="analytics">
              <BarChart3 className="h-4 w-4 mr-2" />
              Analytics
            </TabsTrigger>
            <TabsTrigger value="orders">
              <ShoppingCart className="h-4 w-4 mr-2" />
              Orders
            </TabsTrigger>
            <TabsTrigger value="products">
              <Package className="h-4 w-4 mr-2" />
              Products
            </TabsTrigger>
          </TabsList>

          {/* Analytics Tab */}
          <TabsContent value="analytics" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Monthly Revenue Chart */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5" />
                    Monthly Revenue
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={analytics.monthlyRevenue}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="month" />
                        <YAxis />
                        <Tooltip formatter={(value) => [`₹${value}`, "Revenue"]} />
                        <Line type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ fill: "hsl(var(--primary))" }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Order Status Distribution */}
              <Card>
                <CardHeader>
                  <CardTitle>Order Status Distribution</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-[300px]">
                    {analytics.statusData.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={analytics.statusData}
                            cx="50%"
                            cy="50%"
                            labelLine={false}
                            label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                            outerRadius={100}
                            fill="#8884d8"
                            dataKey="value"
                          >
                            {analytics.statusData.map((_, index) => (
                              <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full flex items-center justify-center text-muted-foreground">
                        No orders yet
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Category-wise Sales */}
              <Card>
                <CardHeader>
                  <CardTitle>Sales by Category</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-[300px]">
                    {analytics.categoryData.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={analytics.categoryData}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="category" />
                          <YAxis />
                          <Tooltip formatter={(value) => [`₹${value}`, "Sales"]} />
                          <Bar dataKey="sales" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full flex items-center justify-center text-muted-foreground">
                        No sales data yet
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Top Selling Products */}
              <Card>
                <CardHeader>
                  <CardTitle>Top Selling Products</CardTitle>
                </CardHeader>
                <CardContent>
                  {analytics.topProducts.length > 0 ? (
                    <div className="space-y-4">
                      {analytics.topProducts.map((product, index) => (
                        <div key={product.name} className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary">
                              {index + 1}
                            </div>
                            <div>
                              <p className="font-medium">{product.name}</p>
                              <p className="text-sm text-muted-foreground">{product.quantity} units sold</p>
                            </div>
                          </div>
                          <p className="font-semibold text-green-600">₹{product.revenue.toLocaleString()}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="h-[200px] flex items-center justify-center text-muted-foreground">
                      No sales yet
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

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
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold">Orders Received</h2>
              <div className="flex gap-2 text-sm">
                <Badge variant="outline" className="gap-1">
                  <span className="w-2 h-2 rounded-full bg-yellow-500"></span>
                  {orders.filter(o => o.status === "placed").length} Placed
                </Badge>
                <Badge variant="outline" className="gap-1">
                  <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                  {orders.filter(o => o.status === "confirmed").length} Confirmed
                </Badge>
                <Badge variant="outline" className="gap-1">
                  <span className="w-2 h-2 rounded-full bg-green-500"></span>
                  {orders.filter(o => o.status === "delivered").length} Delivered
                </Badge>
              </div>
            </div>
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
                  <Card key={order.id} className="overflow-hidden">
                    <div className={`h-1 ${getStatusColor(order.status)}`} />
                    <CardContent className="p-4">
                      <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-4 mb-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-lg">Order #{order.id.slice(0, 8)}</p>
                            <Badge className={getStatusColor(order.status)}>{order.status}</Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {new Date(order.created_at).toLocaleString()}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-2xl font-bold text-primary">₹{order.total_amount.toLocaleString()}</p>
                          <Badge variant="outline">{order.payment_method} • {order.payment_status}</Badge>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <div className="bg-muted/50 p-3 rounded-lg">
                          <p className="text-sm font-medium mb-2 flex items-center gap-2">
                            <Package className="h-4 w-4" />
                            Buyer Details
                          </p>
                          <div className="space-y-1 text-sm">
                            <p><span className="text-muted-foreground">Name:</span> {order.buyer_name}</p>
                            <p><span className="text-muted-foreground">Phone:</span> {order.buyer_phone}</p>
                            <p><span className="text-muted-foreground">Address:</span> {order.delivery_address || "N/A"}</p>
                          </div>
                        </div>

                        {order.items && order.items.length > 0 && (
                          <div className="bg-muted/50 p-3 rounded-lg">
                            <p className="text-sm font-medium mb-2">Order Items</p>
                            <div className="space-y-1">
                              {order.items.map((item, idx) => (
                                <div key={idx} className="flex justify-between text-sm">
                                  <span>{item.product_name} × {item.quantity}</span>
                                  <span className="font-medium">₹{(item.price_at_purchase * item.quantity).toLocaleString()}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="text-sm font-medium">Update Status:</span>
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
