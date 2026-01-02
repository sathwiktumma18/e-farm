import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Check, X, User, Package, ShoppingCart } from "lucide-react";

interface FarmerProfile {
  id: string;
  user_id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  village: string | null;
  district: string | null;
  state: string | null;
  is_approved: boolean | null;
}

interface Product {
  id: string;
  name: string;
  description: string | null;
  price: number;
  category: string;
  image_url: string | null;
  is_approved: boolean | null;
  is_active: boolean | null;
  farmer_id: string;
  farmer_name?: string;
}

interface Order {
  id: string;
  total_amount: number;
  status: string;
  payment_method: string | null;
  payment_status: string | null;
  delivery_address: string | null;
  created_at: string;
  buyer_name?: string;
}

const AdminDashboard = () => {
  const { user, role, loading } = useAuth();
  const navigate = useNavigate();
  const [farmers, setFarmers] = useState<FarmerProfile[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    if (!loading && (!user || role !== "admin")) {
      navigate("/");
      toast.error("Access denied. Admin only.");
    }
  }, [user, role, loading, navigate]);

  useEffect(() => {
    if (user && role === "admin") {
      fetchData();
    }
  }, [user, role]);

  const fetchData = async () => {
    setLoadingData(true);
    await Promise.all([fetchFarmers(), fetchProducts(), fetchOrders()]);
    setLoadingData(false);
  };

  const fetchFarmers = async () => {
    const { data: rolesData } = await supabase
      .from("user_roles")
      .select("user_id")
      .eq("role", "farmer");

    if (rolesData) {
      const farmerIds = rolesData.map((r) => r.user_id);
      const { data: profilesData } = await supabase
        .from("profiles")
        .select("*")
        .in("user_id", farmerIds);

      if (profilesData) {
        setFarmers(profilesData);
      }
    }
  };

  const fetchProducts = async () => {
    const { data } = await supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });

    if (data) {
      // Get farmer names
      const farmerIds = [...new Set(data.map((p) => p.farmer_id))];
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, full_name")
        .in("user_id", farmerIds);

      const profileMap = new Map(profiles?.map((p) => [p.user_id, p.full_name]) || []);
      
      setProducts(
        data.map((p) => ({
          ...p,
          farmer_name: profileMap.get(p.farmer_id) || "Unknown",
        }))
      );
    }
  };

  const fetchOrders = async () => {
    const { data } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });

    if (data) {
      const buyerIds = [...new Set(data.map((o) => o.buyer_id).filter(Boolean))];
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, full_name")
        .in("user_id", buyerIds as string[]);

      const profileMap = new Map(profiles?.map((p) => [p.user_id, p.full_name]) || []);

      setOrders(
        data.map((o) => ({
          ...o,
          buyer_name: profileMap.get(o.buyer_id || "") || "Unknown",
        }))
      );
    }
  };

  const approveFarmer = async (userId: string) => {
    const { error } = await supabase
      .from("profiles")
      .update({ is_approved: true })
      .eq("user_id", userId);

    if (error) {
      toast.error("Failed to approve farmer");
    } else {
      toast.success("Farmer approved!");
      fetchFarmers();
    }
  };

  const rejectFarmer = async (userId: string) => {
    const { error } = await supabase
      .from("profiles")
      .update({ is_approved: false })
      .eq("user_id", userId);

    if (error) {
      toast.error("Failed to reject farmer");
    } else {
      toast.success("Farmer rejected");
      fetchFarmers();
    }
  };

  const approveProduct = async (productId: string) => {
    const { error } = await supabase
      .from("products")
      .update({ is_approved: true })
      .eq("id", productId);

    if (error) {
      toast.error("Failed to approve product");
    } else {
      toast.success("Product approved!");
      fetchProducts();
    }
  };

  const rejectProduct = async (productId: string) => {
    const { error } = await supabase
      .from("products")
      .update({ is_approved: false, is_active: false })
      .eq("id", productId);

    if (error) {
      toast.error("Failed to reject product");
    } else {
      toast.success("Product rejected");
      fetchProducts();
    }
  };

  if (loading || loadingData) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Loading...</p>
      </div>
    );
  }

  const pendingFarmers = farmers.filter((f) => !f.is_approved);
  const pendingProducts = products.filter((p) => !p.is_approved && p.is_active);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      <main className="flex-grow container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-8">Admin Dashboard</h1>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Pending Farmers</CardTitle>
              <User className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{pendingFarmers.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Pending Products</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{pendingProducts.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
              <ShoppingCart className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{orders.length}</div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="farmers" className="space-y-4">
          <TabsList>
            <TabsTrigger value="farmers">
              Farmers {pendingFarmers.length > 0 && <Badge className="ml-2">{pendingFarmers.length}</Badge>}
            </TabsTrigger>
            <TabsTrigger value="products">
              Products {pendingProducts.length > 0 && <Badge className="ml-2">{pendingProducts.length}</Badge>}
            </TabsTrigger>
            <TabsTrigger value="orders">Orders</TabsTrigger>
          </TabsList>

          <TabsContent value="farmers" className="space-y-4">
            <h2 className="text-xl font-semibold">Farmer Approvals</h2>
            {farmers.length === 0 ? (
              <p className="text-muted-foreground">No farmers registered yet.</p>
            ) : (
              <div className="grid gap-4">
                {farmers.map((farmer) => (
                  <Card key={farmer.id}>
                    <CardContent className="flex items-center justify-between p-4">
                      <div>
                        <p className="font-medium">{farmer.full_name || "No name"}</p>
                        <p className="text-sm text-muted-foreground">{farmer.email}</p>
                        <p className="text-sm text-muted-foreground">
                          {[farmer.village, farmer.district, farmer.state].filter(Boolean).join(", ") || "No location"}
                        </p>
                        <p className="text-sm text-muted-foreground">Phone: {farmer.phone || "N/A"}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {farmer.is_approved ? (
                          <Badge variant="default" className="bg-green-500">Approved</Badge>
                        ) : (
                          <>
                            <Button size="sm" onClick={() => approveFarmer(farmer.user_id)}>
                              <Check className="h-4 w-4 mr-1" /> Approve
                            </Button>
                            <Button size="sm" variant="destructive" onClick={() => rejectFarmer(farmer.user_id)}>
                              <X className="h-4 w-4 mr-1" /> Reject
                            </Button>
                          </>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="products" className="space-y-4">
            <h2 className="text-xl font-semibold">Product Approvals</h2>
            {products.length === 0 ? (
              <p className="text-muted-foreground">No products added yet.</p>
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
                            By: {product.farmer_name} | Category: {product.category}
                          </p>
                          <p className="text-sm font-semibold text-primary">₹{product.price}</p>
                          <p className="text-sm text-muted-foreground">{product.description}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {product.is_approved ? (
                          <Badge variant="default" className="bg-green-500">Approved</Badge>
                        ) : !product.is_active ? (
                          <Badge variant="destructive">Rejected</Badge>
                        ) : (
                          <>
                            <Button size="sm" onClick={() => approveProduct(product.id)}>
                              <Check className="h-4 w-4 mr-1" /> Approve
                            </Button>
                            <Button size="sm" variant="destructive" onClick={() => rejectProduct(product.id)}>
                              <X className="h-4 w-4 mr-1" /> Reject
                            </Button>
                          </>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="orders" className="space-y-4">
            <h2 className="text-xl font-semibold">All Orders</h2>
            {orders.length === 0 ? (
              <p className="text-muted-foreground">No orders yet.</p>
            ) : (
              <div className="grid gap-4">
                {orders.map((order) => (
                  <Card key={order.id}>
                    <CardContent className="p-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-medium">Order #{order.id.slice(0, 8)}</p>
                          <p className="text-sm text-muted-foreground">Buyer: {order.buyer_name}</p>
                          <p className="text-sm text-muted-foreground">Address: {order.delivery_address || "N/A"}</p>
                          <p className="text-sm">Payment: {order.payment_method} ({order.payment_status})</p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-primary">₹{order.total_amount}</p>
                          <Badge>{order.status}</Badge>
                          <p className="text-xs text-muted-foreground mt-1">
                            {new Date(order.created_at).toLocaleDateString()}
                          </p>
                        </div>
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

export default AdminDashboard;
