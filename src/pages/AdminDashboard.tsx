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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { Check, X, User, Package, ShoppingCart, Edit, Trash2 } from "lucide-react";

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
  location: string | null;
  unit: string;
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
  
  // Edit dialogs
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editingFarmer, setEditingFarmer] = useState<FarmerProfile | null>(null);
  
  // Delete dialogs
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);
  const [deletingFarmer, setDeletingFarmer] = useState<FarmerProfile | null>(null);

  // Route protection handled inline below - no useEffect redirect needed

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

  // Edit product
  const handleUpdateProduct = async () => {
    if (!editingProduct) return;
    
    const { error } = await supabase
      .from("products")
      .update({
        name: editingProduct.name,
        price: editingProduct.price,
        description: editingProduct.description,
        category: editingProduct.category,
        location: editingProduct.location,
      })
      .eq("id", editingProduct.id);

    if (error) {
      toast.error("Failed to update product");
    } else {
      toast.success("Product updated successfully!");
      setEditingProduct(null);
      fetchProducts();
    }
  };

  // Delete product
  const handleDeleteProduct = async () => {
    if (!deletingProduct) return;
    
    const { error } = await supabase
      .from("products")
      .delete()
      .eq("id", deletingProduct.id);

    if (error) {
      toast.error("Failed to delete product");
    } else {
      toast.success("Product deleted successfully!");
      setDeletingProduct(null);
      fetchProducts();
    }
  };

  // Update farmer profile
  const handleUpdateFarmer = async () => {
    if (!editingFarmer) return;
    
    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: editingFarmer.full_name,
        phone: editingFarmer.phone,
        village: editingFarmer.village,
        district: editingFarmer.district,
        state: editingFarmer.state,
      })
      .eq("user_id", editingFarmer.user_id);

    if (error) {
      toast.error("Failed to update farmer");
    } else {
      toast.success("Farmer updated successfully!");
      setEditingFarmer(null);
      fetchFarmers();
    }
  };

  // Delete farmer (deactivate)
  const handleDeleteFarmer = async () => {
    if (!deletingFarmer) return;
    
    // Deactivate all farmer's products
    await supabase
      .from("products")
      .update({ is_active: false })
      .eq("farmer_id", deletingFarmer.user_id);

    // Mark farmer as not approved
    const { error } = await supabase
      .from("profiles")
      .update({ is_approved: false })
      .eq("user_id", deletingFarmer.user_id);

    if (error) {
      toast.error("Failed to remove farmer");
    } else {
      toast.success("Farmer removed from platform!");
      setDeletingFarmer(null);
      fetchFarmers();
      fetchProducts();
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Loading...</p>
      </div>
    );
  }

  // Early return for unauthorized access - prevents UI flash
  if (!user || role !== "admin") {
    navigate("/");
    toast.error("Access denied. Admin only.");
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
            <h2 className="text-xl font-semibold">Manage Farmers</h2>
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
                        <Button size="sm" variant="outline" onClick={() => setEditingFarmer(farmer)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button size="sm" variant="destructive" onClick={() => setDeletingFarmer(farmer)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="products" className="space-y-4">
            <h2 className="text-xl font-semibold">Manage Products</h2>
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
                          <p className="text-sm font-semibold text-primary">₹{product.price}/{product.unit}</p>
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
                        <Button size="sm" variant="outline" onClick={() => setEditingProduct(product)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button size="sm" variant="destructive" onClick={() => setDeletingProduct(product)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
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

      {/* Edit Product Dialog */}
      <Dialog open={!!editingProduct} onOpenChange={() => setEditingProduct(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Product</DialogTitle>
          </DialogHeader>
          {editingProduct && (
            <div className="space-y-4">
              <div>
                <Label>Name</Label>
                <Input
                  value={editingProduct.name}
                  onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                />
              </div>
              <div>
                <Label>Price (₹)</Label>
                <Input
                  type="number"
                  value={editingProduct.price}
                  onChange={(e) => setEditingProduct({ ...editingProduct, price: Number(e.target.value) })}
                />
              </div>
              <div>
                <Label>Category</Label>
                <Input
                  value={editingProduct.category}
                  onChange={(e) => setEditingProduct({ ...editingProduct, category: e.target.value })}
                />
              </div>
              <div>
                <Label>Location</Label>
                <Input
                  value={editingProduct.location || ""}
                  onChange={(e) => setEditingProduct({ ...editingProduct, location: e.target.value })}
                />
              </div>
              <div>
                <Label>Description</Label>
                <Input
                  value={editingProduct.description || ""}
                  onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingProduct(null)}>Cancel</Button>
            <Button onClick={handleUpdateProduct}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Farmer Dialog */}
      <Dialog open={!!editingFarmer} onOpenChange={() => setEditingFarmer(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Farmer</DialogTitle>
          </DialogHeader>
          {editingFarmer && (
            <div className="space-y-4">
              <div>
                <Label>Full Name</Label>
                <Input
                  value={editingFarmer.full_name || ""}
                  onChange={(e) => setEditingFarmer({ ...editingFarmer, full_name: e.target.value })}
                />
              </div>
              <div>
                <Label>Phone</Label>
                <Input
                  value={editingFarmer.phone || ""}
                  onChange={(e) => setEditingFarmer({ ...editingFarmer, phone: e.target.value })}
                />
              </div>
              <div>
                <Label>Village</Label>
                <Input
                  value={editingFarmer.village || ""}
                  onChange={(e) => setEditingFarmer({ ...editingFarmer, village: e.target.value })}
                />
              </div>
              <div>
                <Label>District</Label>
                <Input
                  value={editingFarmer.district || ""}
                  onChange={(e) => setEditingFarmer({ ...editingFarmer, district: e.target.value })}
                />
              </div>
              <div>
                <Label>State</Label>
                <Input
                  value={editingFarmer.state || ""}
                  onChange={(e) => setEditingFarmer({ ...editingFarmer, state: e.target.value })}
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingFarmer(null)}>Cancel</Button>
            <Button onClick={handleUpdateFarmer}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Product Confirmation */}
      <AlertDialog open={!!deletingProduct} onOpenChange={(open) => !open && setDeletingProduct(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Product?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete "{deletingProduct?.name}". This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={(e) => {
                e.preventDefault();
                handleDeleteProduct();
              }} 
              className="bg-destructive text-destructive-foreground"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Farmer Confirmation */}
      <AlertDialog open={!!deletingFarmer} onOpenChange={(open) => !open && setDeletingFarmer(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Farmer?</AlertDialogTitle>
            <AlertDialogDescription>
              This will deactivate "{deletingFarmer?.full_name}" and all their products. The farmer won't be able to sell on the platform anymore.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={(e) => {
                e.preventDefault();
                handleDeleteFarmer();
              }} 
              className="bg-destructive text-destructive-foreground"
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default AdminDashboard;
