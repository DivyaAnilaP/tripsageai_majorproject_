import { useState, useEffect } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { MapPin, Clock, UtensilsCrossed, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

interface ActivityCheckboxProps {
  activity: {
    id: string;
    title: string;
    location?: string | null;
    description?: string | null;
    duration_minutes?: number | null;
    cost?: number | null;
    category?: string | null;
  };
  index: number;
  destinationName?: string;
  itineraryId?: string;
}

// Local food recommendations by destination/region
const foodRecommendations: Record<string, { dish: string; description: string }[]> = {
  "Jaipur": [
    { dish: "Dal Baati Churma", description: "Traditional Rajasthani dish with baked wheat balls and lentils" },
    { dish: "Ghewar", description: "Disc-shaped sweet cake made with flour and soaked in sugar syrup" },
    { dish: "Laal Maas", description: "Fiery red meat curry made with Mathania chillies" },
  ],
  "Delhi": [
    { dish: "Chole Bhature", description: "Spicy chickpea curry with fried bread" },
    { dish: "Paranthe Wali Gali Parathas", description: "Stuffed flatbreads from Old Delhi's famous lane" },
    { dish: "Butter Chicken", description: "Creamy tomato-based chicken curry" },
  ],
  "Mumbai": [
    { dish: "Vada Pav", description: "Spicy potato fritter in a bun - Mumbai's street food king" },
    { dish: "Pav Bhaji", description: "Mixed vegetable curry with buttered bread" },
    { dish: "Bombay Duck Fry", description: "Crispy fried fish, a local coastal delicacy" },
  ],
  "Kerala": [
    { dish: "Appam with Stew", description: "Lacy rice pancakes with coconut milk vegetable stew" },
    { dish: "Karimeen Pollichathu", description: "Pearl spot fish wrapped in banana leaf" },
    { dish: "Puttu and Kadala", description: "Steamed rice cake with black chickpea curry" },
  ],
  "Goa": [
    { dish: "Fish Curry Rice", description: "Tangy coconut fish curry, the soul of Goan cuisine" },
    { dish: "Bebinca", description: "Traditional 16-layer coconut cake dessert" },
    { dish: "Prawn Balchão", description: "Spicy pickled prawns with Goan spices" },
  ],
  "Varanasi": [
    { dish: "Kachori Sabzi", description: "Crispy fried bread with spicy potato curry" },
    { dish: "Malaiyo", description: "Fluffy saffron milk foam dessert (winter special)" },
    { dish: "Banarasi Paan", description: "Betel leaf with sweet fillings, a must-try experience" },
  ],
  "Udaipur": [
    { dish: "Gatte ki Sabzi", description: "Gram flour dumplings in spiced yogurt gravy" },
    { dish: "Kachori", description: "Deep-fried spiced lentil pastry" },
    { dish: "Mawa Kachori", description: "Sweet pastry filled with khoya and nuts" },
  ],
  "default": [
    { dish: "Local Thali", description: "Traditional platter with regional specialties" },
    { dish: "Street Food Tour", description: "Explore local markets for authentic flavors" },
    { dish: "Regional Sweets", description: "Don't miss the local mithai (sweets)" },
  ],
};

export function ActivityCheckbox({ activity, index, destinationName, itineraryId }: ActivityCheckboxProps) {
  const { user } = useAuth();
  const [isVisited, setIsVisited] = useState(false);
  const [showFood, setShowFood] = useState(false);
  const [isToggling, setIsToggling] = useState(false);

  // Load initial state from database
  useEffect(() => {
    if (!user || !itineraryId) return;
    supabase
      .from("activity_completions")
      .select("id")
      .eq("user_id", user.id)
      .eq("activity_id", activity.id)
      .maybeSingle()
      .then(({ data }) => {
        setIsVisited(!!data);
      });
  }, [user, activity.id, itineraryId]);

  const handleToggle = async (checked: boolean) => {
    if (!user || !itineraryId || isToggling) return;
    setIsToggling(true);
    setIsVisited(checked);

    try {
      if (checked) {
        await supabase.from("activity_completions").insert({
          user_id: user.id,
          activity_id: activity.id,
          itinerary_id: itineraryId,
        });
      } else {
        await supabase
          .from("activity_completions")
          .delete()
          .eq("user_id", user.id)
          .eq("activity_id", activity.id);
      }
      // Notify progress tracker
      window.dispatchEvent(new Event("activity-toggled"));
    } catch {
      setIsVisited(!checked); // revert on error
    } finally {
      setIsToggling(false);
    }
  };

  // Get food recommendations for the destination
  const foods = foodRecommendations[destinationName || ""] || foodRecommendations["default"];
  const randomFood = foods[index % foods.length];

  return (
    <div
      className={cn(
        "p-4 rounded-lg border transition-all duration-300",
        isVisited 
          ? "bg-secondary/10 border-secondary/30" 
          : "bg-muted/50 border-border/50 hover:border-primary/30"
      )}
    >
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-3">
          <div className="flex flex-col items-center gap-2">
            <div className={cn(
              "w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium transition-colors",
              isVisited 
                ? "bg-secondary text-secondary-foreground" 
                : "bg-primary/10 text-primary"
            )}>
              {isVisited ? <Check className="h-3 w-3" /> : index + 1}
            </div>
            <Checkbox
              id={`activity-${activity.id}`}
              checked={isVisited}
              onCheckedChange={(checked) => handleToggle(checked === true)}
              disabled={isToggling || !user}
              className="data-[state=checked]:bg-secondary data-[state=checked]:border-secondary"
            />
          </div>
          <div className="flex-1">
            <label 
              htmlFor={`activity-${activity.id}`}
              className={cn(
                "font-medium cursor-pointer transition-colors",
                isVisited && "line-through text-muted-foreground"
              )}
            >
              {activity.title}
            </label>
            {activity.location && (
              <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                <MapPin className="h-3 w-3" />
                {activity.location}
              </p>
            )}
            {isVisited && (
              <div className="mt-2 text-sm text-secondary flex items-center gap-1">
                <Check className="h-4 w-4" />
                Visited! Great job exploring!
              </div>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {activity.duration_minutes && (
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {activity.duration_minutes} min
            </span>
          )}
          {activity.cost && (
            <Badge variant="secondary" className="text-xs">
              ₹{activity.cost}
            </Badge>
          )}
        </div>
      </div>
      
      {activity.description && (
        <p className="text-sm text-muted-foreground mt-2 ml-9">
          {activity.description}
        </p>
      )}
      
      <div className="mt-3 ml-9 flex flex-wrap items-center gap-2">
        {activity.category && (
          <Badge variant="outline" className="text-xs capitalize">
            {activity.category}
          </Badge>
        )}
        
        <button
          onClick={() => setShowFood(!showFood)}
          className="inline-flex items-center gap-1 text-xs text-primary hover:text-primary/80 bg-primary/10 hover:bg-primary/20 px-2 py-1 rounded-full transition-colors"
        >
          <UtensilsCrossed className="h-3 w-3" />
          {showFood ? "Hide Food Tip" : "Local Food to Try!"}
        </button>
      </div>

      {showFood && (
        <div className="mt-3 ml-9 p-3 bg-gradient-to-r from-primary/5 to-marigold/5 rounded-lg border border-primary/20">
          <div className="flex items-start gap-2">
            <div className="w-8 h-8 rounded-full bg-gradient-primary flex items-center justify-center flex-shrink-0">
              <UtensilsCrossed className="h-4 w-4 text-primary-foreground" />
            </div>
            <div>
              <h5 className="font-semibold text-foreground">
                🍽️ Try: {randomFood.dish}
              </h5>
              <p className="text-sm text-muted-foreground mt-1">
                {randomFood.description}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
