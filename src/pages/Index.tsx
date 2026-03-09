import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { DestinationCard } from "@/components/destinations/DestinationCard";
import { CustomerReviews } from "@/components/reviews/CustomerReviews";
import { AITravelQuote } from "@/components/home/AITravelQuote";
import { useSavedDestinations } from "@/components/destinations/useSavedDestinations";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  Compass,
  Sparkles,
  Map,
  Brain,
  ArrowRight,
  Star,
  Users,
  Globe,
  Zap,
} from "lucide-react";

export default function Index() {
  const { savedIds, refresh: refreshSaved } = useSavedDestinations();
  const { data: featuredDestinations, isLoading } = useQuery({
    queryKey: ["featured-destinations"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("destinations")
        .select("*")
        .eq("is_featured", true)
        .limit(6);
      if (error) throw error;
      return data;
    },
  });

  const features = [
    {
      icon: Sparkles,
      title: "AI-Powered Planning",
      description:
        "Our intelligent AI crafts personalized itineraries based on your preferences, budget, and travel style.",
      color: "text-primary",
    },
    {
      icon: Brain,
      title: "Explainable Recommendations",
      description:
        "Understand why each destination and activity was recommended with transparent AI insights.",
      color: "text-secondary",
    },
    {
      icon: Map,
      title: "Curated Experiences",
      description:
        "Discover hidden gems and authentic local experiences curated by travel experts.",
      color: "text-accent",
    },
    {
      icon: Globe,
      title: "Real-Time Updates",
      description:
        "Get live updates on weather, events, and local conditions for your destinations.",
      color: "text-peacock",
    },
  ];

  const stats = [
    { value: "50+", label: "Destinations" },
    { value: "50K+", label: "Happy Travelers" },
    { value: "4.9", label: "User Rating" },
    { value: "100%", label: "AI Accuracy" },
  ];

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-hero py-12 sm:py-20 lg:py-32">
        <div className="absolute inset-0 pattern-mandala" />
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-4xl mx-auto text-center">
            <Badge className="mb-6 bg-primary/10 text-primary border-primary/20">
              <Sparkles className="mr-1 h-3 w-3" />
              AI-Powered Travel Planning
            </Badge>
            <h1 className="text-3xl sm:text-4xl md:text-6xl lg:text-7xl font-bold mb-4 sm:mb-6 leading-tight">
              Discover India with{" "}
              <span className="text-gradient-cultural">Intelligent</span> Travel
              Planning
            </h1>
            <p className="text-base sm:text-xl text-muted-foreground mb-6 sm:mb-8 max-w-2xl mx-auto">
              Experience the magic of AI-crafted itineraries. From the palaces of
              Rajasthan to the backwaters of Kerala, let TripSage be your
              intelligent travel companion.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button
                asChild
                size="lg"
                className="bg-gradient-primary hover:opacity-90 shadow-glow-primary text-lg h-14 px-8"
              >
                <Link to="/plan">
                  <Sparkles className="mr-2 h-5 w-5" />
                  Start Planning
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="text-lg h-14 px-8"
              >
                <Link to="/explore">
                  <Compass className="mr-2 h-5 w-5" />
                  Explore Destinations
                </Link>
              </Button>
            </div>
          </div>
        </div>

        {/* Decorative elements */}
        <div className="absolute top-20 left-10 w-72 h-72 bg-primary/10 rounded-full blur-3xl hidden sm:block" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-secondary/10 rounded-full blur-3xl hidden sm:block" />
      </section>

      {/* Stats Section */}
      <section className="py-8 sm:py-12 border-b border-border">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-8">
            {stats.map((stat, index) => (
              <div key={index} className="text-center">
                <div className="text-2xl sm:text-3xl md:text-4xl font-bold text-gradient-primary mb-1">
                  {stat.value}
                </div>
                <div className="text-muted-foreground">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-12 sm:py-20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <Badge variant="outline" className="mb-4">
              <Zap className="mr-1 h-3 w-3" />
              Why TripSage
            </Badge>
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Travel Smarter with AI
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Our cutting-edge AI understands your preferences and creates
              perfect travel experiences tailored just for you.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <div
                  key={index}
                  className="group p-6 rounded-xl bg-card border border-border/50 hover-lift"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <div
                    className={`w-12 h-12 rounded-lg bg-gradient-primary flex items-center justify-center mb-4`}
                  >
                    <Icon className="h-6 w-6 text-primary-foreground" />
                  </div>
                  <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
                  <p className="text-muted-foreground text-sm">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Featured Destinations */}
      <section className="py-12 sm:py-20 bg-muted/50">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between mb-12">
            <div>
              <Badge variant="outline" className="mb-4">
                <Star className="mr-1 h-3 w-3 fill-current" />
                Top Picks
              </Badge>
              <h2 className="text-3xl md:text-4xl font-bold">
                Featured Destinations
              </h2>
            </div>
            <Button asChild variant="ghost" className="hidden md:flex">
              <Link to="/explore">
                View All <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="aspect-[4/3] rounded-xl animate-shimmer"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {featuredDestinations?.map((destination) => (
                <DestinationCard
                  key={destination.id}
                  destination={destination}
                  isSaved={savedIds.includes(destination.id)}
                  onSaveToggle={refreshSaved}
                />
              ))}
            </div>
          )}

          <div className="text-center mt-8 md:hidden">
            <Button asChild variant="outline">
              <Link to="/explore">
                View All Destinations <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* AI Travel Quote */}
      <section className="py-12">
        <div className="container mx-auto px-4 max-w-2xl">
          <AITravelQuote />
        </div>
      </section>

      {/* Customer Reviews Section */}
      <CustomerReviews />

      {/* CTA Section */}
      <section className="py-12 sm:py-20">
        <div className="container mx-auto px-4">
          <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-cultural p-6 sm:p-8 md:p-16 text-center">
            <div className="absolute inset-0 pattern-mandala opacity-10" />
            <div className="relative z-10">
              <h2 className="text-2xl sm:text-3xl md:text-5xl font-bold text-primary-foreground mb-4">
                Ready to Start Your Journey?
              </h2>
              <p className="text-primary-foreground/80 text-lg mb-8 max-w-2xl mx-auto">
                Join thousands of travelers who trust TripSage to create
                unforgettable experiences across India.
              </p>
              <Button
                asChild
                size="lg"
                variant="secondary"
                className="text-lg h-14 px-8"
              >
                <Link to="/signup">
                  <Users className="mr-2 h-5 w-5" />
                  Get Started Free
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
