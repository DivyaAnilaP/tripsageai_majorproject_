import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { ItineraryCard } from "@/components/itineraries/ItineraryCard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { BookOpen, Plus, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";

export default function ItinerariesPage() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!authLoading && !user) navigate("/login");
  }, [user, authLoading, navigate]);

  const { data: itineraries, isLoading, refetch } = useQuery({
    queryKey: ["my-itineraries", user?.id],
    queryFn: async () => {
      if (!user) return [];
      // Fetch itineraries with their destination images
      const { data: itineraryData, error } = await supabase
        .from("itineraries")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      
      // Fetch destination images for itineraries that have destination_id
      const destinationIds = itineraryData
        ?.filter(it => it.destination_id)
        .map(it => it.destination_id) || [];
      
      let destinationImages: Record<string, string> = {};
      if (destinationIds.length > 0) {
        const { data: destinations } = await supabase
          .from("destinations")
          .select("id, image_url")
          .in("id", destinationIds);
        
        destinations?.forEach(d => {
          if (d.image_url) destinationImages[d.id] = d.image_url;
        });
      }
      
      // Merge destination images into itineraries
      return itineraryData?.map(it => ({
        ...it,
        cover_image_url: it.cover_image_url || (it.destination_id ? destinationImages[it.destination_id] : null)
      })) || [];
    },
    enabled: !!user,
  });

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("itineraries").delete().eq("id", id);
    if (error) toast.error("Failed to delete"); else { toast.success("Deleted!"); refetch(); }
  };

  if (authLoading || isLoading) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <section className="bg-gradient-hero py-16 border-b border-border">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between">
            <div><Badge variant="outline" className="mb-4"><BookOpen className="mr-1 h-3 w-3" />{itineraries?.length || 0} Trips</Badge><h1 className="text-4xl font-bold">My Itineraries</h1></div>
            <Button asChild className="bg-gradient-primary"><Link to="/plan"><Plus className="mr-2 h-4 w-4" />New Trip</Link></Button>
          </div>
        </div>
      </section>
      <section className="py-12">
        <div className="container mx-auto px-4">
          {itineraries?.length === 0 ? (
            <div className="text-center py-20"><BookOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" /><h3 className="text-xl font-semibold mb-2">No trips yet</h3><p className="text-muted-foreground mb-4">Start planning your first adventure!</p><Button asChild className="bg-gradient-primary"><Link to="/plan">Plan a Trip</Link></Button></div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">{itineraries?.map((it) => <ItineraryCard key={it.id} itinerary={it} isOwner onDelete={() => handleDelete(it.id)} />)}</div>
          )}
        </div>
      </section>
      <Footer />
    </div>
  );
}
