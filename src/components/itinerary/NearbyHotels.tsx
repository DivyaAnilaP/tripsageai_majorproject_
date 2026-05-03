import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Hotel, Star, IndianRupee, ExternalLink, MapPin } from "lucide-react";

interface HotelItem {
  name: string;
  category?: string;
  price_per_night?: number;
  rating?: number;
  area?: string;
  highlights?: string[];
  booking_query?: string;
}

interface NearbyHotelsProps {
  hotels: HotelItem[];
  destination?: string;
}

export function NearbyHotels({ hotels, destination }: NearbyHotelsProps) {
  if (!hotels || hotels.length === 0) {
    return (
      <Card className="p-8 text-center">
        <Hotel className="h-10 w-10 mx-auto text-muted-foreground mb-2" />
        <p className="text-muted-foreground">
          Hotel recommendations are being generated. Re-create the itinerary if you don't see them.
        </p>
      </Card>
    );
  }

  const buildLink = (provider: "booking" | "makemytrip" | "agoda", h: HotelItem) => {
    const q = encodeURIComponent(h.booking_query || `${h.name} ${destination || ""}`);
    if (provider === "booking") return `https://www.booking.com/searchresults.html?ss=${q}`;
    if (provider === "makemytrip")
      return `https://www.makemytrip.com/hotels/hotel-listing/?searchText=${q}`;
    return `https://www.agoda.com/search?q=${q}`;
  };

  return (
    <div className="space-y-4">
      <Card className="p-4 bg-primary/5 border-primary/20">
        <p className="text-sm text-muted-foreground">
          🏨 AI-curated stays near <strong>{destination || "your destination"}</strong>. Compare prices
          across booking platforms.
        </p>
      </Card>

      <div className="grid sm:grid-cols-2 gap-4">
        {hotels.map((h, i) => (
          <Card key={i} className="hover:shadow-glow-primary transition-shadow">
            <CardHeader>
              <div className="flex items-start justify-between gap-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <Hotel className="h-4 w-4 text-primary" />
                  {h.name}
                </CardTitle>
                {h.category && <Badge variant="outline">{h.category}</Badge>}
              </div>
              {h.area && (
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <MapPin className="h-3 w-3" /> {h.area}
                </p>
              )}
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                {h.rating != null && (
                  <span className="flex items-center gap-1 text-yellow-600 font-medium">
                    <Star className="h-4 w-4 fill-current" />
                    {h.rating.toFixed(1)}
                  </span>
                )}
                {h.price_per_night != null && (
                  <span className="flex items-center font-semibold">
                    <IndianRupee className="h-4 w-4" />
                    {h.price_per_night.toLocaleString()}
                    <span className="text-xs font-normal text-muted-foreground ml-1">/ night</span>
                  </span>
                )}
              </div>

              {h.highlights && h.highlights.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {h.highlights.slice(0, 4).map((hl, j) => (
                    <Badge key={j} variant="secondary" className="text-xs">
                      {hl}
                    </Badge>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-2 border-t">
                <Button asChild size="sm" variant="outline" className="text-xs gap-1">
                  <a href={buildLink("booking", h)} target="_blank" rel="noopener noreferrer">
                    Booking <ExternalLink className="h-3 w-3" />
                  </a>
                </Button>
                <Button asChild size="sm" variant="outline" className="text-xs gap-1">
                  <a href={buildLink("makemytrip", h)} target="_blank" rel="noopener noreferrer">
                    MakeMyTrip <ExternalLink className="h-3 w-3" />
                  </a>
                </Button>
                <Button asChild size="sm" variant="outline" className="text-xs gap-1">
                  <a href={buildLink("agoda", h)} target="_blank" rel="noopener noreferrer">
                    Agoda <ExternalLink className="h-3 w-3" />
                  </a>
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}