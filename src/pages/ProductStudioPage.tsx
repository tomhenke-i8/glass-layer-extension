import { useState } from "react";
import { getPublicOrigin } from "@/lib/public-url";
import { motion } from "framer-motion";
import {
  Package, Plus, DollarSign, Eye, MoreHorizontal, Search,
  Sparkles, Clock, Pencil, Trash2, Copy, ExternalLink,
  TrendingUp, ShoppingCart, BarChart3, FolderPlus, Filter, Wrench,
  Lock, Rocket
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { usePageTitle } from "@/hooks/usePageTitle";
import { PersonaGate } from "@/components/PersonaGate";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import ProductConfig from "@/components/storefront/ProductConfig";
import ProductBuilder from "@/components/storefront/ProductBuilder";
import SellerOnboarding from "@/components/storefront/SellerOnboarding";
import RevenueFlywheelExplainer from "@/components/storefront/RevenueFlywheelExplainer";
import { useSubscriptionGating } from "@/hooks/useSubscriptionGating";

export default function ProductStudioPage() {
  usePageTitle("Product Studio");
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { canAccessProductStudio, isTrial, freeCampaignsPerMonth } = useSubscriptionGating();
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("products");
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [showFlywheelExplainer, setShowFlywheelExplainer] = useState(false);

  // Fetch product listings
  const { data: listings = [], isLoading: listingsLoading } = useQuery({
    queryKey: ["product-listings", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product_listings")
        .select("*")
        .eq("seller_id", user!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!user,
  });

  // Fetch purchases (sales)
  const { data: sales = [], isLoading: salesLoading } = useQuery({
    queryKey: ["product-sales", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product_purchases")
        .select("*")
        .eq("seller_id", user!.id)
        .eq("status", "completed")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!user,
  });

  // Compute stats
  const totalRevenue = sales.reduce((sum: number, s: any) => sum + (s.seller_earning_cents || 0), 0);
  const totalSales = sales.length;
  const activeProducts = listings.filter((l: any) => l.is_active).length;

  // Get unique categories
  const categories = ["all", ...new Set(listings.map((l: any) => l.category).filter(Boolean))] as string[];

  const filteredListings = listings.filter((l: any) => {
    if (search && !l.title.toLowerCase().includes(search.toLowerCase())) return false;
    if (categoryFilter !== "all" && l.category !== categoryFilter) return false;
    return true;
  });

  const formatPrice = (cents: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("product_listings").delete().eq("id", id);
    if (error) {
      toast.error("Failed to delete listing");
    } else {
      toast.success("Listing deleted");
      queryClient.invalidateQueries({ queryKey: ["product-listings"] });
    }
  };

  const handleToggleActive = async (id: string, currentActive: boolean) => {
    const { error } = await supabase
      .from("product_listings")
      .update({ is_active: !currentActive } as any)
      .eq("id", id);
    if (error) {
      toast.error("Failed to update");
    } else {
      toast.success(currentActive ? "Listing paused" : "Listing activated");
      queryClient.invalidateQueries({ queryKey: ["product-listings"] });
    }
  };

  return (
    <PersonaGate requiredPersona="professional" featureLabel="Product Studio">
      <RevenueFlywheelExplainer forceOpen={showFlywheelExplainer} onClose={() => setShowFlywheelExplainer(false)} />
      <div className="space-y-8 animate-slide-up max-w-5xl mx-auto">
        {/* Free/non-Turnkey upgrade banner */}
        {!canAccessProductStudio && !isTrial && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-xl border border-accent/30 bg-accent/5 p-6 space-y-4"
          >
            <div className="flex items-start gap-4">
              <div className="h-12 w-12 rounded-xl bg-accent/10 flex items-center justify-center shrink-0">
                <Rocket className="h-6 w-6 text-accent" />
              </div>
              <div className="space-y-2">
                <h3 className="text-lg font-bold text-foreground">Your Revenue Engine</h3>
                <p className="text-sm text-muted-foreground">
                  You get <strong>1 free gated campaign per month</strong> to test the waters. 
                  Create a report, send it to up to 10 prospects, and see real engagement data. 
                  Upgrade to <strong>Turnkey ($99/mo)</strong> to collect payments and unlock unlimited campaigns.
                </p>
                <div className="flex items-center gap-3 pt-1">
                  <Badge variant="outline" className="text-xs gap-1">
                    <Lock className="h-3 w-3" /> Payouts locked
                  </Badge>
                  <Badge variant="secondary" className="text-xs">
                    {freeCampaignsPerMonth} free campaign/mo
                  </Badge>
                </div>
              </div>
            </div>
            <Button onClick={() => navigate("/billing")} variant="default" className="gap-2">
              <Sparkles className="h-4 w-4" /> Upgrade to Turnkey — $99/mo
            </Button>
          </motion.div>
        )}

        {isTrial && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-xl border border-primary/30 bg-primary/5 p-4 flex items-center gap-3"
          >
            <Sparkles className="h-5 w-5 text-primary shrink-0" />
            <p className="text-sm text-foreground">
              <strong>Trial mode:</strong> You have full Turnkey access during your trial. 
              Make a sale and you'll never want to go back.
            </p>
          </motion.div>
        )}

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4"
        >
          <div>
            <div className="flex items-center gap-3 mb-1">
              <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <Package className="h-5 w-5 text-primary" />
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                Product Studio
              </h1>
            </div>
            <p className="text-muted-foreground text-sm mt-1">
              Create, price, and sell reports and services. You keep 75% of every sale.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setShowFlywheelExplainer(true)} className="gap-1.5 text-muted-foreground">
              <Sparkles className="h-3.5 w-3.5" /> How It Works
            </Button>
            <Button onClick={() => setShowCreateDialog(true)} className="gap-2">
              <Plus className="h-4 w-4" />
              New Product
            </Button>
          </div>
        </motion.div>

        {/* Stats Cards */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-1 sm:grid-cols-3 gap-4"
        >
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <DollarSign className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{formatPrice(totalRevenue)}</p>
                <p className="text-xs text-muted-foreground">Total Earnings</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <ShoppingCart className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{totalSales}</p>
                <p className="text-xs text-muted-foreground">Total Sales</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-accent/10 flex items-center justify-center">
                <TrendingUp className="h-5 w-5 text-accent" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{activeProducts}</p>
                <p className="text-xs text-muted-foreground">Active Products</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Seller Onboarding — show for Turnkey/Trial users */}
        {(canAccessProductStudio || isTrial) && (
          <SellerOnboarding />
        )}

        {/* Tabs: Products / Sales */}
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="products" className="gap-1.5">
              <Package className="h-3.5 w-3.5" /> Products
            </TabsTrigger>
            <TabsTrigger value="builder" className="gap-1.5">
              <Wrench className="h-3.5 w-3.5" /> Builder
            </TabsTrigger>
            <TabsTrigger value="sales" className="gap-1.5">
              <BarChart3 className="h-3.5 w-3.5" /> Sales
            </TabsTrigger>
          </TabsList>

          <TabsContent value="products" className="mt-6 space-y-4">
            {/* Search + Category Filter */}
            <div className="flex gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search products..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9 h-10 rounded-xl"
                />
              </div>
              {categories.length > 2 && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm" className="gap-1.5 h-10">
                      <Filter className="h-3.5 w-3.5" />
                      {categoryFilter === "all" ? "All" : categoryFilter}
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    {categories.map((c) => (
                      <DropdownMenuItem key={c} onClick={() => setCategoryFilter(c)}>
                        {c === "all" ? "All Categories" : c}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>

            {listingsLoading ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((i) => (
                  <Card key={i}><CardContent className="p-4 space-y-3"><Skeleton className="h-4 w-3/4" /><Skeleton className="h-3 w-1/2" /></CardContent></Card>
                ))}
              </div>
            ) : filteredListings.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredListings.map((listing: any, i: number) => (
                  <motion.div
                    key={listing.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 + i * 0.05 }}
                  >
                    <Card className="group hover:border-primary/30 transition-all">
                      <CardContent className="p-4 space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <h3 className="font-semibold text-foreground text-sm truncate">{listing.title}</h3>
                            <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                              {listing.description || "No description"}
                            </p>
                          </div>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm" className="h-7 w-7 p-0">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem className="gap-2 text-xs" onClick={() => handleToggleActive(listing.id, listing.is_active)}>
                                {listing.is_active ? "Pause" : "Activate"}
                              </DropdownMenuItem>
                              <DropdownMenuItem className="gap-2 text-xs" onClick={() => {
                                const url = `${window.location.origin}/s/${listing.source_shared_page_id}`;
                                navigator.clipboard.writeText(url);
                                toast.success("Link copied");
                              }}>
                                <Copy className="h-3.5 w-3.5" /> Copy Link
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem className="gap-2 text-xs text-destructive" onClick={() => handleDelete(listing.id)}>
                                <Trash2 className="h-3.5 w-3.5" /> Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>

                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-lg font-bold text-foreground">{formatPrice(listing.price_cents)}</span>
                            {listing.is_recurring && (
                              <Badge variant="secondary" className="text-[10px]">
                                /{listing.recurring_interval || "mo"}
                              </Badge>
                            )}
                          </div>
                          <Badge variant={listing.is_active ? "default" : "secondary"} className="text-[10px]">
                            {listing.is_active ? "Active" : "Paused"}
                          </Badge>
                        </div>

                        <div className="flex items-center gap-4 text-xs text-muted-foreground pt-1 border-t border-border">
                          <span className="flex items-center gap-1"><Eye className="h-3 w-3" />{listing.view_count} views</span>
                          <span className="flex items-center gap-1"><ShoppingCart className="h-3 w-3" />{listing.purchase_count} sales</span>
                          {listing.category && (
                            <Badge variant="outline" className="text-[10px] ml-auto">{listing.category}</Badge>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="text-center py-16">
                <div className="h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                  <Package className="h-8 w-8 text-primary/50" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">No products yet</h3>
                <p className="text-sm text-muted-foreground mb-6 max-w-sm mx-auto">
                  Create your first sellable report or service. Generate a report, set your price, and start earning.
                </p>
                <Button onClick={() => setShowCreateDialog(true)} className="gap-2">
                  <Plus className="h-4 w-4" /> Create Your First Product
                </Button>
              </div>
            )}
          </TabsContent>

          <TabsContent value="builder" className="mt-6">
            <ProductBuilder
              onCreated={(id) => {
                setTab("products");
                queryClient.invalidateQueries({ queryKey: ["product-listings"] });
              }}
            />
          </TabsContent>

          <TabsContent value="sales" className="mt-6">
            {salesLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => <Skeleton key={i} className="h-16 w-full" />)}
              </div>
            ) : sales.length > 0 ? (
              <div className="space-y-3">
                {sales.map((sale: any) => {
                  const listing = listings.find((l: any) => l.id === sale.listing_id);
                  return (
                    <Card key={sale.id}>
                      <CardContent className="p-4 flex items-center justify-between">
                        <div className="min-w-0">
                          <p className="font-medium text-sm text-foreground truncate">
                            {listing?.title || "Unknown Product"}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {sale.buyer_email} • {formatDate(sale.created_at)}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-bold text-foreground">{formatPrice(sale.seller_earning_cents)}</p>
                          <p className="text-[10px] text-muted-foreground">
                            {formatPrice(sale.amount_cents)} total • {formatPrice(sale.platform_fee_cents)} fee
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-16">
                <div className="h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                  <ShoppingCart className="h-8 w-8 text-primary/50" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">No sales yet</h3>
                <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                  Once customers purchase your products, their transactions will appear here.
                </p>
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* Create Product Dialog */}
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Package className="h-5 w-5 text-primary" />
                Create New Product
              </DialogTitle>
            </DialogHeader>
            <ProductConfig
              onCreated={(id) => {
                setShowCreateDialog(false);
                queryClient.invalidateQueries({ queryKey: ["product-listings"] });
                toast.success("Product created! Share the link to start selling.");
              }}
            />
          </DialogContent>
        </Dialog>
      </div>
    </PersonaGate>
  );
}
