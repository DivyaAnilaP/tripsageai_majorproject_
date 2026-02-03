import { useSearchParams } from "react-router-dom";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { TripPlannerForm } from "@/components/planner/TripPlannerForm";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Sparkles, Loader2 } from "lucide-react";

export default function PlanPage() {
  const [searchParams] = useSearchParams();
  const preSelectedDestination = searchParams.get("destination") || undefined;

  const { data: destinations, isLoading } = useQuery({
    queryKey: ["destinations-list"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("destinations")
        .select("id, name, region")
        .order("name");
      if (error) throw error;
      return data;
    },
  });

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {/* Header */}
      <section className="bg-gradient-hero py-16 border-b border-border">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <Badge className="mb-4 bg-primary/10 text-primary border-primary/20">
              <Sparkles className="mr-1 h-3 w-3" />
              AI-Powered Planning
            </Badge>
            <h1 className="text-4xl md:text-5xl font-bold mb-4">
              Plan Your <span className="text-gradient-cultural">Dream Trip</span>
            </h1>
            <p className="text-muted-foreground text-lg">
              Let our AI create a personalized itinerary tailored to your preferences
            </p>
          </div>
        </div>
      </section>

      {/* Planner Form */}
      <section className="py-12">
        <div className="container mx-auto px-4">
          <div className="max-w-2xl mx-auto">
            {isLoading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : (
              <TripPlannerForm
                destinations={destinations || []}
                preSelectedDestination={preSelectedDestination}
              />
            )}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
