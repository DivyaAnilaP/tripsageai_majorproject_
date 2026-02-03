import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plane, Train, Bus, Car, Clock, IndianRupee, Lightbulb } from "lucide-react";

interface TransportOption {
  mode: string;
  name: string;
  duration: string;
  cost: number;
  frequency: string;
  bookingTip: string;
  comfortLevel: string;
}

interface LocalTransport {
  options: string[];
  tips: string[];
  dailyBudget: number;
}

interface TransportData {
  recommended: string;
  options: TransportOption[];
  localTransport: LocalTransport;
}

interface TransportOptionsProps {
  transport: TransportData;
}

const getModeIcon = (mode: string) => {
  switch (mode.toLowerCase()) {
    case "flight":
      return Plane;
    case "train":
      return Train;
    case "bus":
      return Bus;
    case "car":
      return Car;
    default:
      return Train;
  }
};

const getComfortColor = (level: string) => {
  switch (level.toLowerCase()) {
    case "high":
      return "bg-emerald-500/10 text-emerald-600 border-emerald-500/20";
    case "medium":
      return "bg-amber-500/10 text-amber-600 border-amber-500/20";
    case "low":
      return "bg-red-500/10 text-red-600 border-red-500/20";
    default:
      return "bg-primary/10 text-primary border-primary/20";
  }
};

export function TransportOptions({ transport }: TransportOptionsProps) {
  if (!transport || !transport.options) return null;

  return (
    <Card className="overflow-hidden">
      <CardHeader className="bg-gradient-to-r from-primary/5 to-secondary/5">
        <CardTitle className="flex items-center gap-2">
          <Train className="h-5 w-5 text-primary" />
          Transport Options
          <Badge variant="outline" className="ml-auto bg-primary/10 text-primary">
            Recommended: {transport.recommended?.charAt(0).toUpperCase() + transport.recommended?.slice(1)}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-4 space-y-4">
        {/* Inter-city Transport Options */}
        <div className="grid gap-3">
          {transport.options?.map((option, idx) => {
            const Icon = getModeIcon(option.mode);
            const isRecommended = option.mode.toLowerCase() === transport.recommended?.toLowerCase();
            
            return (
              <div
                key={idx}
                className={`p-4 rounded-lg border transition-all ${
                  isRecommended
                    ? "border-primary bg-primary/5 ring-1 ring-primary/20"
                    : "border-border bg-card hover:border-primary/30"
                }`}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${isRecommended ? "bg-primary/20" : "bg-muted"}`}>
                      <Icon className={`h-5 w-5 ${isRecommended ? "text-primary" : "text-muted-foreground"}`} />
                    </div>
                    <div>
                      <div className="font-semibold flex items-center gap-2">
                        {option.mode.charAt(0).toUpperCase() + option.mode.slice(1)}
                        {isRecommended && (
                          <Badge className="bg-gradient-primary text-xs">Best Choice</Badge>
                        )}
                      </div>
                      <div className="text-sm text-muted-foreground">{option.name}</div>
                    </div>
                  </div>
                  <Badge variant="outline" className={getComfortColor(option.comfortLevel)}>
                    {option.comfortLevel} comfort
                  </Badge>
                </div>
                
                <div className="flex flex-wrap gap-4 text-sm mt-3">
                  <div className="flex items-center gap-1 text-muted-foreground">
                    <Clock className="h-3.5 w-3.5" />
                    <span>{option.duration}</span>
                  </div>
                  <div className="flex items-center gap-1 text-muted-foreground">
                    <IndianRupee className="h-3.5 w-3.5" />
                    <span>₹{option.cost?.toLocaleString()}</span>
                  </div>
                  <div className="text-muted-foreground">
                    {option.frequency}
                  </div>
                </div>
                
                <div className="mt-3 p-2 bg-muted/50 rounded-md flex items-start gap-2">
                  <Lightbulb className="h-4 w-4 text-amber-500 mt-0.5 flex-shrink-0" />
                  <span className="text-xs text-muted-foreground">{option.bookingTip}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Local Transport */}
        {transport.localTransport && (
          <div className="mt-4 p-4 rounded-lg bg-muted/30 border border-border">
            <h4 className="font-semibold mb-3 flex items-center gap-2">
              <Car className="h-4 w-4 text-primary" />
              Local Transport
              <Badge variant="secondary" className="ml-auto">
                ~₹{transport.localTransport.dailyBudget}/day
              </Badge>
            </h4>
            
            <div className="flex flex-wrap gap-2 mb-3">
              {transport.localTransport.options?.map((opt, idx) => (
                <Badge key={idx} variant="outline">
                  {opt}
                </Badge>
              ))}
            </div>
            
            <div className="space-y-1">
              {transport.localTransport.tips?.map((tip, idx) => (
                <div key={idx} className="text-xs text-muted-foreground flex items-center gap-1">
                  <span className="text-primary">•</span>
                  {tip}
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
