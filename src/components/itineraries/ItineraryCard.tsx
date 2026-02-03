import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Calendar, MapPin, Heart, Eye, MoreVertical, Trash2, Edit, Globe, Lock } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatDistanceToNow } from "date-fns";

interface ItineraryCardProps {
  itinerary: {
    id: string;
    title: string;
    description: string | null;
    destination_name: string | null;
    start_date: string | null;
    end_date: string | null;
    duration_days: number | null;
    status: string | null;
    is_public: boolean | null;
    cover_image_url: string | null;
    ai_generated: boolean | null;
    likes_count: number | null;
    views_count: number | null;
    created_at: string;
    travel_style: string | null;
    profiles?: {
      full_name: string | null;
      avatar_url: string | null;
    } | null;
  };
  isOwner?: boolean;
  onDelete?: () => void;
  onTogglePublic?: () => void;
}

const statusColors: Record<string, string> = {
  draft: "bg-muted text-muted-foreground",
  planned: "bg-secondary/20 text-secondary",
  active: "bg-primary/20 text-primary",
  completed: "bg-peacock/20 text-peacock",
  cancelled: "bg-destructive/20 text-destructive",
};

export function ItineraryCard({ itinerary, isOwner, onDelete, onTogglePublic }: ItineraryCardProps) {
  const formatDate = (date: string | null) => {
    if (!date) return "";
    return new Date(date).toLocaleDateString("en-IN", {
      month: "short",
      day: "numeric",
    });
  };

  return (
    <Card className="group overflow-hidden hover-lift border-border/50 bg-card">
      <div className="relative aspect-[16/9] overflow-hidden">
        <img
          src={itinerary.cover_image_url || "https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=800"}
          alt={itinerary.title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-foreground/70 via-foreground/20 to-transparent" />

        {/* Status Badge */}
        <div className="absolute top-3 left-3 flex items-center gap-2">
          <Badge className={`${statusColors[itinerary.status || "draft"]} capitalize`}>
            {itinerary.status || "Draft"}
          </Badge>
          {itinerary.ai_generated && (
            <Badge className="bg-gold/20 text-gold-foreground">
              ✨ AI Generated
            </Badge>
          )}
        </div>

        {/* Actions */}
        {isOwner && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                size="icon"
                variant="ghost"
                className="absolute top-3 right-3 h-8 w-8 rounded-full glass"
              >
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild>
                <Link to={`/itineraries/${itinerary.id}/edit`}>
                  <Edit className="mr-2 h-4 w-4" />
                  Edit
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onTogglePublic}>
                {itinerary.is_public ? (
                  <>
                    <Lock className="mr-2 h-4 w-4" />
                    Make Private
                  </>
                ) : (
                  <>
                    <Globe className="mr-2 h-4 w-4" />
                    Make Public
                  </>
                )}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onDelete} className="text-destructive">
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}

        {/* Title & Destination */}
        <div className="absolute bottom-3 left-3 right-3">
          <h3 className="text-lg font-bold text-card-foreground line-clamp-1">
            {itinerary.title}
          </h3>
          {itinerary.destination_name && (
            <div className="flex items-center gap-1 text-card-foreground/80 text-sm mt-1">
              <MapPin className="h-3.5 w-3.5" />
              <span>{itinerary.destination_name}</span>
            </div>
          )}
        </div>
      </div>

      <CardContent className="p-4">
        {/* Description */}
        {itinerary.description && (
          <p className="text-muted-foreground text-sm line-clamp-2 mb-3">
            {itinerary.description}
          </p>
        )}

        {/* Date & Duration */}
        <div className="flex items-center gap-4 text-sm text-muted-foreground mb-3">
          {itinerary.start_date && (
            <div className="flex items-center gap-1.5">
              <Calendar className="h-4 w-4" />
              <span>
                {formatDate(itinerary.start_date)}
                {itinerary.end_date && ` - ${formatDate(itinerary.end_date)}`}
              </span>
            </div>
          )}
          {itinerary.duration_days && (
            <span className="text-xs bg-muted px-2 py-0.5 rounded-full">
              {itinerary.duration_days} days
            </span>
          )}
        </div>

        {/* Travel Style */}
        {itinerary.travel_style && (
          <Badge variant="outline" className="mb-3 capitalize">
            {itinerary.travel_style}
          </Badge>
        )}

        {/* Stats & Author */}
        <div className="flex items-center justify-between pt-3 border-t border-border">
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <span className="flex items-center gap-1">
              <Heart className="h-4 w-4" />
              {itinerary.likes_count || 0}
            </span>
            <span className="flex items-center gap-1">
              <Eye className="h-4 w-4" />
              {itinerary.views_count || 0}
            </span>
          </div>

          {itinerary.profiles && (
            <div className="flex items-center gap-2">
              <Avatar className="h-6 w-6">
                <AvatarImage src={itinerary.profiles.avatar_url || undefined} />
                <AvatarFallback className="text-xs bg-gradient-primary text-primary-foreground">
                  {itinerary.profiles.full_name?.charAt(0) || "T"}
                </AvatarFallback>
              </Avatar>
              <span className="text-xs text-muted-foreground">
                {itinerary.profiles.full_name || "Traveler"}
              </span>
            </div>
          )}
        </div>

        <Link to={`/itineraries/${itinerary.id}`}>
          <Button variant="outline" className="w-full mt-4">
            View Details
          </Button>
        </Link>
      </CardContent>
    </Card>
  );
}

