import { useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { MapPin, Clock, UtensilsCrossed, Check } from "lucide-react";
import { cn } from "@/lib/utils";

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

export function ActivityCheckbox({ activity, index, destinationName, itineraryId }: ActivityCheckboxProps & { itineraryId?: string }) {
  const storageKey = itineraryId ? `activity-progress-${itineraryId}` : null;
  
  const [isVisited, setIsVisited] = useState(() => {
    if (!storageKey) return false;
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "{}");
      return !!saved[activity.id];
    } catch { return false; }
  });
  const [showFood, setShowFood] = useState(false);

  const handleToggle = (checked: boolean) => {
    setIsVisited(checked);
    if (storageKey) {
      try {
        const saved = JSON.parse(localStorage.getItem(storageKey) || "{}");
        saved[activity.id] = checked;
        localStorage.setItem(storageKey, JSON.stringify(saved));
        window.dispatchEvent(new Event("activity-toggled"));
      } catch {}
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
          ? "bg-green-500/10 border-green-500/30" 
          : "bg-muted/50 border-border/50 hover:border-primary/30"
      )}
    >
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-3">
          <div className="flex flex-col items-center gap-2">
            <div className={cn(
              "w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium transition-colors",
              isVisited 
                ? "bg-green-500 text-white" 
                : "bg-primary/10 text-primary"
            )}>
              {isVisited ? <Check className="h-3 w-3" /> : index + 1}
            </div>
            <Checkbox
              id={`activity-${activity.id}`}
              checked={isVisited}
              onCheckedChange={(checked) => handleToggle(checked === true)}
              className="data-[state=checked]:bg-green-500 data-[state=checked]:border-green-500"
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
              <div className="mt-2 text-sm text-green-600 flex items-center gap-1">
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
        
        {/* Food Recommendation Button */}
        <button
          onClick={() => setShowFood(!showFood)}
          className="inline-flex items-center gap-1 text-xs text-orange-600 hover:text-orange-700 bg-orange-100 hover:bg-orange-200 px-2 py-1 rounded-full transition-colors"
        >
          <UtensilsCrossed className="h-3 w-3" />
          {showFood ? "Hide Food Tip" : "Local Food to Try!"}
        </button>
      </div>

      {/* Food Recommendation */}
      {showFood && (
        <div className="mt-3 ml-9 p-3 bg-gradient-to-r from-orange-50 to-yellow-50 dark:from-orange-950/30 dark:to-yellow-950/30 rounded-lg border border-orange-200 dark:border-orange-800">
          <div className="flex items-start gap-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-r from-orange-400 to-red-400 flex items-center justify-center flex-shrink-0">
              <UtensilsCrossed className="h-4 w-4 text-white" />
            </div>
            <div>
              <h5 className="font-semibold text-orange-800 dark:text-orange-200">
                🍽️ Try: {randomFood.dish}
              </h5>
              <p className="text-sm text-orange-700 dark:text-orange-300 mt-1">
                {randomFood.description}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
