import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Plane, Train, Bus, Search, MapPin, ArrowRight, 
  Clock, IndianRupee, ExternalLink, Loader2, Sparkles
} from "lucide-react";

interface TransportBookingProps {
  destination: string;
}

interface TransportOption {
  id: string;
  name: string;
  operator: string;
  departureTime: string;
  arrivalTime: string;
  duration: string;
  price: number;
  type: string;
  bookingUrl: string;
  availability: string;
}

const BOOKING_URLS = {
  train: "https://www.irctc.co.in",
  flight: "https://www.makemytrip.com/flights",
  bus: "https://www.redbus.in"
};

// Simulated transport options based on popular routes
const generateTransportOptions = (origin: string, destination: string, mode: string): TransportOption[] => {
  const baseOptions = {
    train: [
      { name: "Rajdhani Express", operator: "Indian Railways", duration: "6h 30m", price: 1850, availability: "Available" },
      { name: "Shatabdi Express", operator: "Indian Railways", duration: "5h 45m", price: 1450, availability: "RAC" },
      { name: "Duronto Express", operator: "Indian Railways", duration: "7h 00m", price: 1650, availability: "Available" },
      { name: "Superfast Express", operator: "Indian Railways", duration: "8h 15m", price: 950, availability: "WL-5" },
    ],
    flight: [
      { name: "AI-505", operator: "Air India", duration: "1h 45m", price: 5499, availability: "5 seats" },
      { name: "6E-2045", operator: "IndiGo", duration: "1h 50m", price: 4299, availability: "12 seats" },
      { name: "UK-824", operator: "Vistara", duration: "1h 40m", price: 6199, availability: "3 seats" },
      { name: "SG-312", operator: "SpiceJet", duration: "2h 05m", price: 3899, availability: "8 seats" },
    ],
    bus: [
      { name: "Volvo A/C Sleeper", operator: "VRL Travels", duration: "10h 00m", price: 1200, availability: "18 seats" },
      { name: "Mercedes Multi-Axle", operator: "SRS Travels", duration: "9h 30m", price: 1450, availability: "12 seats" },
      { name: "Scania A/C Seater", operator: "Orange Travels", duration: "11h 00m", price: 950, availability: "25 seats" },
      { name: "Volvo B11R Sleeper", operator: "Neeta Travels", duration: "10h 30m", price: 1350, availability: "8 seats" },
    ]
  };

  const options = baseOptions[mode as keyof typeof baseOptions] || [];
  const now = new Date();
  
  return options.map((opt, idx) => ({
    ...opt,
    id: `${mode}-${idx}`,
    type: mode,
    departureTime: `${(6 + idx * 3).toString().padStart(2, '0')}:${idx % 2 === 0 ? '00' : '30'}`,
    arrivalTime: calculateArrival(`${(6 + idx * 3).toString().padStart(2, '0')}:${idx % 2 === 0 ? '00' : '30'}`, opt.duration),
    bookingUrl: `${BOOKING_URLS[mode as keyof typeof BOOKING_URLS]}?from=${encodeURIComponent(origin)}&to=${encodeURIComponent(destination)}`
  }));
};

const calculateArrival = (departure: string, duration: string): string => {
  const [depHours, depMins] = departure.split(':').map(Number);
  const durationMatch = duration.match(/(\d+)h\s*(\d+)?m?/);
  if (!durationMatch) return departure;
  
  const durHours = parseInt(durationMatch[1]) || 0;
  const durMins = parseInt(durationMatch[2]) || 0;
  
  let totalMins = (depHours * 60 + depMins) + (durHours * 60 + durMins);
  const arrHours = Math.floor(totalMins / 60) % 24;
  const arrMins = totalMins % 60;
  
  return `${arrHours.toString().padStart(2, '0')}:${arrMins.toString().padStart(2, '0')}`;
};

export function TransportBooking({ destination }: TransportBookingProps) {
  const [origin, setOrigin] = useState("");
  const [searchDone, setSearchDone] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<{ trains: TransportOption[], flights: TransportOption[], buses: TransportOption[] }>({
    trains: [],
    flights: [],
    buses: []
  });

  const handleSearch = async () => {
    if (!origin.trim()) return;
    
    setLoading(true);
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    setResults({
      trains: generateTransportOptions(origin, destination, "train"),
      flights: generateTransportOptions(origin, destination, "flight"),
      buses: generateTransportOptions(origin, destination, "bus"),
    });
    setSearchDone(true);
    setLoading(false);
  };

  const getAvailabilityColor = (availability: string) => {
    if (availability.includes("Available") || availability.includes("seats")) {
      return "bg-emerald-500/10 text-emerald-600 border-emerald-500/20";
    }
    if (availability.includes("RAC")) {
      return "bg-amber-500/10 text-amber-600 border-amber-500/20";
    }
    return "bg-red-500/10 text-red-600 border-red-500/20";
  };

  const renderTransportCard = (option: TransportOption) => (
    <div 
      key={option.id}
      className="p-4 bg-card rounded-lg border border-border hover:border-primary/30 transition-all hover:shadow-md"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <span className="font-semibold">{option.name}</span>
            <Badge variant="outline" className="text-xs">{option.operator}</Badge>
          </div>
          
          <div className="flex items-center gap-4 text-sm">
            <div className="text-center">
              <div className="font-medium text-lg">{option.departureTime}</div>
              <div className="text-xs text-muted-foreground">{origin}</div>
            </div>
            
            <div className="flex-1 flex items-center gap-2 px-2">
              <div className="h-px flex-1 bg-border" />
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Clock className="h-3 w-3" />
                {option.duration}
              </div>
              <div className="h-px flex-1 bg-border" />
            </div>
            
            <div className="text-center">
              <div className="font-medium text-lg">{option.arrivalTime}</div>
              <div className="text-xs text-muted-foreground">{destination}</div>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="flex items-center gap-1 font-bold text-lg">
              <IndianRupee className="h-4 w-4" />
              {option.price.toLocaleString()}
            </div>
            <Badge variant="outline" className={getAvailabilityColor(option.availability)}>
              {option.availability}
            </Badge>
          </div>
          
          <Button 
            size="sm" 
            className="bg-gradient-primary hover:opacity-90"
            onClick={() => window.open(option.bookingUrl, '_blank')}
          >
            Book <ExternalLink className="ml-1 h-3 w-3" />
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <Card className="overflow-hidden">
      <CardHeader className="bg-gradient-to-r from-primary/5 to-secondary/5">
        <CardTitle className="flex items-center gap-2">
          <MapPin className="h-5 w-5 text-primary" />
          Book Your Transport
          <Badge variant="outline" className="ml-auto bg-primary/10 text-primary">
            <Sparkles className="h-3 w-3 mr-1" />
            Live Booking
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-6">
        {/* Origin Input */}
        <div className="space-y-4 mb-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 space-y-2">
              <Label className="flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                Your Current Location
              </Label>
              <Input 
                placeholder="e.g., Delhi, Mumbai, Bangalore"
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
                className="h-12"
              />
            </div>
            
            <div className="flex items-end">
              <ArrowRight className="h-5 w-5 text-muted-foreground mb-4 hidden sm:block" />
            </div>
            
            <div className="flex-1 space-y-2">
              <Label className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-primary" />
                Destination
              </Label>
              <Input 
                value={destination}
                disabled
                className="h-12 bg-muted"
              />
            </div>
          </div>
          
          <Button 
            onClick={handleSearch}
            disabled={!origin.trim() || loading}
            className="w-full sm:w-auto bg-gradient-primary hover:opacity-90"
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Searching...
              </>
            ) : (
              <>
                <Search className="mr-2 h-4 w-4" />
                Search Transport Options
              </>
            )}
          </Button>
        </div>

        {/* Results */}
        {searchDone && (
          <Tabs defaultValue="trains" className="space-y-4">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="trains" className="gap-2">
                <Train className="h-4 w-4" />
                Trains ({results.trains.length})
              </TabsTrigger>
              <TabsTrigger value="flights" className="gap-2">
                <Plane className="h-4 w-4" />
                Flights ({results.flights.length})
              </TabsTrigger>
              <TabsTrigger value="buses" className="gap-2">
                <Bus className="h-4 w-4" />
                Buses ({results.buses.length})
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="trains" className="space-y-3">
              <div className="flex items-center justify-between text-sm text-muted-foreground mb-2">
                <span>Available trains from {origin} to {destination}</span>
                <Button variant="link" size="sm" onClick={() => window.open(BOOKING_URLS.train, '_blank')}>
                  View on IRCTC <ExternalLink className="ml-1 h-3 w-3" />
                </Button>
              </div>
              {results.trains.map(renderTransportCard)}
            </TabsContent>
            
            <TabsContent value="flights" className="space-y-3">
              <div className="flex items-center justify-between text-sm text-muted-foreground mb-2">
                <span>Available flights from {origin} to {destination}</span>
                <Button variant="link" size="sm" onClick={() => window.open(BOOKING_URLS.flight, '_blank')}>
                  View on MakeMyTrip <ExternalLink className="ml-1 h-3 w-3" />
                </Button>
              </div>
              {results.flights.map(renderTransportCard)}
            </TabsContent>
            
            <TabsContent value="buses" className="space-y-3">
              <div className="flex items-center justify-between text-sm text-muted-foreground mb-2">
                <span>Available buses from {origin} to {destination}</span>
                <Button variant="link" size="sm" onClick={() => window.open(BOOKING_URLS.bus, '_blank')}>
                  View on RedBus <ExternalLink className="ml-1 h-3 w-3" />
                </Button>
              </div>
              {results.buses.map(renderTransportCard)}
            </TabsContent>
          </Tabs>
        )}

        {!searchDone && !loading && (
          <div className="text-center py-8 text-muted-foreground">
            <MapPin className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>Enter your location above to find transport options</p>
            <p className="text-sm mt-1">We'll show you trains, flights, and buses to {destination}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
