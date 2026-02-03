import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  CheckCircle2, 
  AlertTriangle, 
  Shield, 
  MapPin,
  Clock,
  Phone,
  Loader2,
  Bell
} from "lucide-react";
import { toast } from "sonner";

interface CheckPoint {
  id: string;
  name: string;
  expectedTime: string;
  status: "pending" | "confirmed" | "overdue";
  confirmedAt?: string;
}

interface SafetyCheckinProps {
  groupId: string;
  checkpoints: CheckPoint[];
  totalMembers: number;
  confirmedCount: number;
}

export function SafetyCheckin({ groupId, checkpoints, totalMembers, confirmedCount }: SafetyCheckinProps) {
  const [loading, setLoading] = useState<string | null>(null);
  const [confirmedCheckpoints, setConfirmedCheckpoints] = useState<Set<string>>(new Set());

  const progressPercentage = totalMembers > 0 ? (confirmedCount / totalMembers) * 100 : 0;
  const allConfirmed = confirmedCount === totalMembers;

  const handleCheckin = async (checkpointId: string, checkpointName: string) => {
    setLoading(checkpointId);
    
    // Simulate API call and location fetch
    try {
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      setConfirmedCheckpoints(prev => new Set([...prev, checkpointId]));
      toast.success(`Checked in at ${checkpointName}!`, {
        description: "Your group has been notified"
      });
    } catch (error) {
      toast.error("Failed to check in");
    } finally {
      setLoading(null);
    }
  };

  const handleSOS = () => {
    toast.error("SOS Alert Sent!", {
      description: "Emergency contacts have been notified with your location",
      duration: 5000
    });
  };

  return (
    <div className="space-y-4">
      {/* Group Status Card */}
      <Card className="border-border/50">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg flex items-center gap-2">
                <Shield className="h-5 w-5 text-primary" />
                Safety Status
              </CardTitle>
              <CardDescription>
                Real-time check-in for your group
              </CardDescription>
            </div>
            {allConfirmed && (
              <Badge className="bg-emerald-500 hover:bg-emerald-600 gap-1">
                <CheckCircle2 className="h-3 w-3" />
                All Safe
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Progress Bar */}
          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="text-muted-foreground">Group Check-in Progress</span>
              <span className="font-medium">{confirmedCount}/{totalMembers} confirmed</span>
            </div>
            <Progress value={progressPercentage} className="h-3" />
          </div>

          {/* Quick Check-in Button */}
          <Button 
            className="w-full h-14 text-lg bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-600 hover:to-green-700"
            onClick={() => handleCheckin("quick", "Current Location")}
            disabled={loading !== null}
          >
            {loading === "quick" ? (
              <>
                <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                Confirming Location...
              </>
            ) : (
              <>
                <CheckCircle2 className="h-5 w-5 mr-2" />
                I've Reached Safely
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Checkpoints */}
      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <MapPin className="h-4 w-4 text-primary" />
            Trip Checkpoints
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {checkpoints.map((checkpoint) => {
            const isConfirmed = confirmedCheckpoints.has(checkpoint.id) || checkpoint.status === "confirmed";
            const isOverdue = checkpoint.status === "overdue";
            
            return (
              <div 
                key={checkpoint.id}
                className={`flex items-center gap-3 p-3 rounded-lg border ${
                  isConfirmed 
                    ? "bg-emerald-500/10 border-emerald-500/30" 
                    : isOverdue 
                    ? "bg-amber-500/10 border-amber-500/30"
                    : "bg-muted/30 border-border"
                }`}
              >
                <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                  isConfirmed 
                    ? "bg-emerald-500/20" 
                    : isOverdue 
                    ? "bg-amber-500/20"
                    : "bg-muted"
                }`}>
                  {isConfirmed ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                  ) : isOverdue ? (
                    <AlertTriangle className="h-5 w-5 text-amber-500" />
                  ) : (
                    <Clock className="h-5 w-5 text-muted-foreground" />
                  )}
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="font-medium">{checkpoint.name}</div>
                  <div className="text-xs text-muted-foreground flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    Expected: {checkpoint.expectedTime}
                    {checkpoint.confirmedAt && (
                      <span className="text-emerald-500 ml-2">
                        • Confirmed at {checkpoint.confirmedAt}
                      </span>
                    )}
                  </div>
                </div>

                {!isConfirmed && (
                  <Button 
                    size="sm" 
                    variant={isOverdue ? "default" : "outline"}
                    onClick={() => handleCheckin(checkpoint.id, checkpoint.name)}
                    disabled={loading === checkpoint.id}
                    className={isOverdue ? "bg-amber-500 hover:bg-amber-600" : ""}
                  >
                    {loading === checkpoint.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      "Check In"
                    )}
                  </Button>
                )}
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Emergency Actions */}
      <Card className="border-destructive/30 bg-destructive/5">
        <CardContent className="p-4">
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <h4 className="font-semibold text-destructive flex items-center gap-2">
                <AlertTriangle className="h-4 w-4" />
                Emergency
              </h4>
              <p className="text-sm text-muted-foreground">
                Send SOS with your location to emergency contacts
              </p>
            </div>
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                size="sm"
                className="border-destructive/30 text-destructive hover:bg-destructive hover:text-destructive-foreground"
              >
                <Phone className="h-4 w-4 mr-1" />
                Call 112
              </Button>
              <Button 
                variant="destructive" 
                size="sm"
                onClick={handleSOS}
              >
                <Bell className="h-4 w-4 mr-1" />
                SOS
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
