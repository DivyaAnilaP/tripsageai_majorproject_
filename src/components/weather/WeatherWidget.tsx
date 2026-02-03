import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Cloud, Droplets, Wind, Eye, Sun } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface WeatherWidgetProps {
  latitude?: number | null;
  longitude?: number | null;
  name: string;
  compact?: boolean;
}

interface WeatherData {
  temperature: number;
  condition: string;
  humidity: number;
  icon: string;
  feelsLike: number;
  windSpeed: number;
  visibility: string;
  uvIndex: string;
}

export function WeatherWidget({ latitude, longitude, name, compact = false }: WeatherWidgetProps) {
  const { data: weather, isLoading } = useQuery({
    queryKey: ["weather", name, latitude, longitude],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke("get-weather", {
        body: { latitude, longitude, name },
      });
      if (error) throw error;
      return data as WeatherData;
    },
    staleTime: 1000 * 60 * 30, // 30 minutes
  });

  if (isLoading) {
    return compact ? (
      <Skeleton className="h-6 w-20" />
    ) : (
      <Skeleton className="h-24 w-full" />
    );
  }

  if (!weather) return null;

  if (compact) {
    return (
      <div className="flex items-center gap-2 text-sm">
        <span className="text-lg">{weather.icon}</span>
        <span className="font-medium">{weather.temperature}°C</span>
        <span className="text-muted-foreground">{weather.condition}</span>
      </div>
    );
  }

  return (
    <div className="p-4 rounded-xl bg-gradient-to-br from-primary/10 via-secondary/5 to-transparent border border-border/50">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          <span className="text-4xl">{weather.icon}</span>
          <div>
            <div className="text-3xl font-bold">{weather.temperature}°C</div>
            <div className="text-sm text-muted-foreground">Feels like {weather.feelsLike}°C</div>
          </div>
        </div>
        <div className="text-right">
          <div className="font-semibold text-lg">{weather.condition}</div>
          <div className="text-sm text-muted-foreground">{name}</div>
        </div>
      </div>
      
      <div className="grid grid-cols-4 gap-2 text-sm">
        <div className="flex items-center gap-1 text-muted-foreground">
          <Droplets className="h-3.5 w-3.5" />
          <span>{weather.humidity}%</span>
        </div>
        <div className="flex items-center gap-1 text-muted-foreground">
          <Wind className="h-3.5 w-3.5" />
          <span>{weather.windSpeed} km/h</span>
        </div>
        <div className="flex items-center gap-1 text-muted-foreground">
          <Eye className="h-3.5 w-3.5" />
          <span>{weather.visibility}</span>
        </div>
        <div className="flex items-center gap-1 text-muted-foreground">
          <Sun className="h-3.5 w-3.5" />
          <span>UV: {weather.uvIndex}</span>
        </div>
      </div>
    </div>
  );
}
