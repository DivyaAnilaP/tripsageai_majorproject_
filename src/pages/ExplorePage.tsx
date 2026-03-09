import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { DestinationCard } from "@/components/destinations/DestinationCard";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Search, Filter, MapPin, Loader2 } from "lucide-react";

const travelTags = [
  "All",
  "heritage",
  "beach",
  "nature",
  "adventure",
  "spiritual",
  "romantic",
  "wildlife",
  "budget",
];

export default function ExplorePage() {
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const [selectedTag, setSelectedTag] = useState("All");
  const [sortBy, setSortBy] = useState("rating");

  const { data: destinations, isLoading } = useQuery({
    queryKey: ["destinations", selectedTag, sortBy],
    queryFn: async () => {
      let query = supabase.from("destinations").select("*");

      if (selectedTag !== "All") {
        query = query.contains("tags", [selectedTag]);
      }

      if (sortBy === "rating") {
        query = query.order("rating", { ascending: false });
      } else if (sortBy === "budget-low") {
        query = query.order("average_budget", { ascending: true });
      } else if (sortBy === "budget-high") {
        query = query.order("average_budget", { ascending: false });
      } else {
        query = query.order("name", { ascending: true });
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

  const filteredDestinations = destinations?.filter(
    (dest) =>
      dest.name.toLowerCase().includes(search.toLowerCase()) ||
      dest.region?.toLowerCase().includes(search.toLowerCase()) ||
      dest.description?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {/* Header */}
      <section className="bg-gradient-hero py-16 border-b border-border">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <Badge variant="outline" className="mb-4">
              <MapPin className="mr-1 h-3 w-3" />
              {destinations?.length || 0} Destinations
            </Badge>
            <h1 className="text-4xl md:text-5xl font-bold mb-4">
              Explore <span className="text-gradient-primary">India</span>
            </h1>
            <p className="text-muted-foreground text-lg mb-8">
              Discover incredible destinations across the subcontinent
            </p>

            {/* Search */}
            <div className="relative max-w-xl mx-auto">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                placeholder="Search destinations..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-12 h-14 text-lg"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Filters */}
      <section className="py-6 border-b border-border bg-card">
        <div className="container mx-auto px-4">
          <div className="flex flex-col gap-4 items-start sm:items-center sm:flex-row sm:justify-between">
            {/* Tags */}
            <div className="flex flex-wrap gap-2">
              {travelTags.map((tag) => (
                <Button
                  key={tag}
                  variant={selectedTag === tag ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedTag(tag)}
                  className={selectedTag === tag ? "bg-gradient-primary" : ""}
                >
                  {tag === "All" ? "All" : tag.charAt(0).toUpperCase() + tag.slice(1)}
                </Button>
              ))}
            </div>

            {/* Sort */}
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="rating">Top Rated</SelectItem>
                  <SelectItem value="name">Name A-Z</SelectItem>
                  <SelectItem value="budget-low">Budget: Low to High</SelectItem>
                  <SelectItem value="budget-high">Budget: High to Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </section>

      {/* Results */}
      <section className="py-12">
        <div className="container mx-auto px-4">
          {isLoading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : filteredDestinations?.length === 0 ? (
            <div className="text-center py-20">
              <MapPin className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">No destinations found</h3>
              <p className="text-muted-foreground">
                Try adjusting your search or filters
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
              {filteredDestinations?.map((destination) => (
                <DestinationCard key={destination.id} destination={destination} />
              ))}
            </div>
          )}
        </div>
      </section>

      <Footer />
    </div>
  );
}
