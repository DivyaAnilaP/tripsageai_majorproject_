import { Link } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Heart, MapPin, Star, IndianRupee, Loader2 } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { WeatherWidget } from "@/components/weather/WeatherWidget";
import { useDestinationImage } from "@/hooks/useDestinationImage";

interface DestinationCardProps {
  destination: {
    id: string;
    name: string;
    description: string | null;
    country: string;
    region: string | null;
    image_url: string | null;
    rating: number | null;
    highlights: string[] | null;
    best_time_to_visit: string | null;
    average_budget: number | null;
    tags: string[] | null;
    latitude?: number | null;
    longitude?: number | null;
  };
  isSaved?: boolean;
  onSaveToggle?: () => void;
  showWeather?: boolean;
}

export function DestinationCard({ destination, isSaved = false, onSaveToggle, showWeather = true }: DestinationCardProps) {
  const { user } = useAuth();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(isSaved);
  const { imageUrl, loading: imageLoading } = useDestinationImage(destination.name, destination.image_url, destination.id);

  const handleSave = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!user) {
      toast.error("Please sign in to save destinations");
      return;
    }

    setSaving(true);
    try {
      if (saved) {
        await supabase
          .from("saved_destinations")
          .delete()
          .eq("user_id", user.id)
          .eq("destination_id", destination.id);
        setSaved(false);
        toast.success("Removed from saved destinations");
      } else {
        await supabase.from("saved_destinations").insert({
          user_id: user.id,
          destination_id: destination.id,
        });
        setSaved(true);
        toast.success("Saved to your destinations!");
      }
      onSaveToggle?.();
    } catch (error) {
      toast.error("Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="group overflow-hidden hover-lift border-border/50 bg-card">
      <div className="relative aspect-[4/3] overflow-hidden">
        {imageLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-muted">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        )}
        <img
          src={imageUrl}
          alt={destination.name}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
          onError={(e) => {
            e.currentTarget.src = "/placeholder.svg";
          }}
        />
        {/* Stronger gradient overlay for text readability */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
        
        {/* Save Button */}
        <Button
          size="icon"
          variant="ghost"
          className={`absolute top-3 right-3 h-9 w-9 rounded-full glass ${
            saved ? "text-destructive" : "text-card-foreground"
          }`}
          onClick={handleSave}
          disabled={saving}
        >
          <Heart className={`h-5 w-5 ${saved ? "fill-current" : ""}`} />
        </Button>

        {/* Rating */}
        {destination.rating && (
          <div className="absolute top-3 left-3 flex items-center gap-1 px-2 py-1 rounded-full glass text-sm font-medium">
            <Star className="h-4 w-4 fill-marigold text-marigold" />
            <span>{destination.rating}</span>
          </div>
        )}

        {/* Location - with text shadow for better visibility on any image */}
        <div className="absolute bottom-3 left-3 right-3">
          <h3 className="text-xl font-bold text-white mb-1 drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">{destination.name}</h3>
          <div className="flex items-center gap-1 text-white/90 text-sm drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
            <MapPin className="h-3.5 w-3.5" />
            <span>{destination.region}, {destination.country}</span>
          </div>
        </div>
      </div>

      <CardContent className="p-4">
        {/* Weather Widget */}
        {showWeather && (
          <div className="mb-3">
            <WeatherWidget 
              latitude={destination.latitude} 
              longitude={destination.longitude} 
              name={destination.name}
              compact
            />
          </div>
        )}

        <p className="text-muted-foreground text-sm line-clamp-2 mb-3">
          {destination.description}
        </p>

        {/* Tags */}
        <div className="flex flex-wrap gap-1.5 mb-3">
          {destination.tags?.slice(0, 3).map((tag) => (
            <Badge key={tag} variant="secondary" className="text-xs capitalize">
              {tag}
            </Badge>
          ))}
        </div>

        {/* Budget & Season */}
        <div className="flex items-center justify-between text-sm">
          {destination.average_budget && (
            <div className="flex items-center gap-1 text-muted-foreground">
              <IndianRupee className="h-3.5 w-3.5" />
              <span>From ₹{destination.average_budget.toLocaleString()}</span>
            </div>
          )}
          {destination.best_time_to_visit && (
            <span className="text-muted-foreground text-xs">
              Best: {destination.best_time_to_visit}
            </span>
          )}
        </div>

        <Link to={`/plan?destination=${destination.id}`}>
          <Button className="w-full mt-4 bg-gradient-primary hover:opacity-90">
            Plan Trip
          </Button>
        </Link>
      </CardContent>
    </Card>
  );
}
