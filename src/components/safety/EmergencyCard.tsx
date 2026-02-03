import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Phone, 
  Hospital, 
  Shield, 
  MapPin, 
  Download, 
  ExternalLink,
  Ambulance,
  AlertTriangle,
  Building
} from "lucide-react";

interface EmergencyContact {
  name: string;
  number: string;
  type: "police" | "hospital" | "ambulance" | "helpline" | "embassy";
}

interface EmergencyCardProps {
  destination: string;
  contacts: EmergencyContact[];
  nearestHospital?: {
    name: string;
    distance: string;
    phone: string;
  };
  evacuationPoint?: {
    name: string;
    coordinates: string;
  };
}

const contactTypeIcons = {
  police: Shield,
  hospital: Hospital,
  ambulance: Ambulance,
  helpline: Phone,
  embassy: Building,
};

const contactTypeColors = {
  police: "bg-blue-500/10 text-blue-500",
  hospital: "bg-red-500/10 text-red-500",
  ambulance: "bg-orange-500/10 text-orange-500",
  helpline: "bg-emerald-500/10 text-emerald-500",
  embassy: "bg-purple-500/10 text-purple-500",
};

export function EmergencyCard({ destination, contacts, nearestHospital, evacuationPoint }: EmergencyCardProps) {
  const handleCall = (number: string) => {
    window.location.href = `tel:${number}`;
  };

  const handleDownloadOffline = () => {
    // Create downloadable emergency info
    const emergencyInfo = {
      destination,
      contacts,
      nearestHospital,
      evacuationPoint,
      generatedAt: new Date().toISOString(),
    };
    
    const blob = new Blob([JSON.stringify(emergencyInfo, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `emergency-info-${destination.toLowerCase().replace(/\s+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Card className="border-destructive/30 overflow-hidden">
      <CardHeader className="bg-gradient-to-r from-destructive/10 to-destructive/5 pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-destructive" />
            Emergency Info - {destination}
          </CardTitle>
          <Button variant="outline" size="sm" onClick={handleDownloadOffline} className="gap-1">
            <Download className="h-3 w-3" />
            Save Offline
          </Button>
        </div>
      </CardHeader>
      <CardContent className="p-4 space-y-4">
        {/* Quick Dial */}
        <div className="grid grid-cols-2 gap-2">
          <Button 
            variant="destructive" 
            className="h-16 flex-col gap-1"
            onClick={() => handleCall("112")}
          >
            <Phone className="h-5 w-5" />
            <span className="text-sm">Emergency 112</span>
          </Button>
          <Button 
            variant="outline" 
            className="h-16 flex-col gap-1 border-destructive/30 text-destructive hover:bg-destructive hover:text-destructive-foreground"
            onClick={() => handleCall("108")}
          >
            <Ambulance className="h-5 w-5" />
            <span className="text-sm">Ambulance 108</span>
          </Button>
        </div>

        {/* Nearest Hospital */}
        {nearestHospital && (
          <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center flex-shrink-0">
                <Hospital className="h-5 w-5 text-red-500" />
              </div>
              <div className="flex-1">
                <div className="font-medium text-sm">Nearest Hospital</div>
                <div className="font-semibold">{nearestHospital.name}</div>
                <div className="text-xs text-muted-foreground flex items-center gap-2 mt-1">
                  <MapPin className="h-3 w-3" />
                  {nearestHospital.distance}
                  <span>•</span>
                  <Phone className="h-3 w-3" />
                  {nearestHospital.phone}
                </div>
              </div>
              <Button 
                size="sm" 
                variant="ghost"
                onClick={() => handleCall(nearestHospital.phone)}
              >
                <Phone className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {/* Emergency Contacts */}
        <div>
          <h4 className="text-sm font-medium mb-2">Emergency Contacts</h4>
          <div className="space-y-2">
            {contacts.map((contact, idx) => {
              const Icon = contactTypeIcons[contact.type];
              const colorClass = contactTypeColors[contact.type];
              
              return (
                <div 
                  key={idx}
                  className="flex items-center gap-3 p-2 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors"
                >
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${colorClass}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="flex-1">
                    <div className="text-sm font-medium">{contact.name}</div>
                    <div className="text-xs text-muted-foreground">{contact.number}</div>
                  </div>
                  <Button 
                    size="sm" 
                    variant="ghost"
                    onClick={() => handleCall(contact.number)}
                  >
                    <Phone className="h-4 w-4" />
                  </Button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Evacuation Point */}
        {evacuationPoint && (
          <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-amber-500/20 flex items-center justify-center flex-shrink-0">
                <MapPin className="h-5 w-5 text-amber-500" />
              </div>
              <div className="flex-1">
                <div className="font-medium text-sm">Evacuation Point</div>
                <div className="font-semibold">{evacuationPoint.name}</div>
                <div className="text-xs text-muted-foreground">
                  {evacuationPoint.coordinates}
                </div>
              </div>
              <Button size="sm" variant="outline" className="gap-1">
                <ExternalLink className="h-3 w-3" />
                Map
              </Button>
            </div>
          </div>
        )}

        {/* Disclaimer */}
        <p className="text-xs text-muted-foreground text-center pt-2 border-t border-border">
          Always verify emergency numbers before traveling. Information may change.
        </p>
      </CardContent>
    </Card>
  );
}
