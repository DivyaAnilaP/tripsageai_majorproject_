import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { MapPin, Calendar, Loader2, IndianRupee, Brain, Users } from "lucide-react";
import { WeatherWidget } from "@/components/weather/WeatherWidget";
import { TransportBooking } from "@/components/transport/TransportBooking";
import { AIExplainability } from "@/components/explainability/AIExplainability";
import { DynamicAIInsights } from "@/components/explainability/DynamicAIInsights";
import { ExportPDF } from "@/components/itinerary/ExportPDF";
import { ActivityCheckbox } from "@/components/itinerary/ActivityCheckbox";
import { TripCountdown } from "@/components/itinerary/TripCountdown";
import { ActivityProgressTracker } from "@/components/itinerary/ActivityProgressTracker";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { SharedTripToggle } from "@/components/shared-trip/SharedTripToggle";
import { SharedTripChat } from "@/components/shared-trip/SharedTripChat";
import { SharedGroupInviteCode } from "@/components/shared-trip/SharedGroupInviteCode";
import { JoinSharedGroupDialog } from "@/components/shared-trip/JoinSharedGroupDialog";
import { CreateFamilyGroup } from "@/components/shared-trip/CreateFamilyGroup";
import { useAuth } from "@/hooks/useAuth";
import { NearbyHotels } from "@/components/itinerary/NearbyHotels";

export default function ItineraryDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [sharedGroupId, setSharedGroupId] = useState<string | null>(null);
  const [userFamilyGroupId, setUserFamilyGroupId] = useState<string | null>(null);
  const { data: itinerary, isLoading } = useQuery({
    queryKey: ["itinerary", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("itineraries")
        .select("*, itinerary_days(*, activities(*)), destinations(*)")
        .eq("id", id)
        .single();
      if (error) throw error;
      return data;
    },
  });

  // Fetch user's family group (for shared trip feature)
  useQuery({
    queryKey: ["user-family-group", user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data } = await supabase
        .from("user_group_members")
        .select("group_id, user_groups(id, group_type)")
        .eq("user_id", user.id)
        .limit(1)
        .single();
      
      if (data?.group_id) {
        setUserFamilyGroupId(data.group_id);
      }
      return data;
    },
    enabled: !!user,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!itinerary) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        Itinerary not found
      </div>
    );
  }

  const aiExplanation = itinerary.ai_explanation as any;
  const destination = itinerary.destinations;
  const totalActivities = itinerary.itinerary_days?.reduce(
    (sum: number, day: any) => sum + (day.activities?.length || 0), 0
  ) || 0;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {/* Header */}
      <section className="bg-gradient-hero py-16 border-b border-border">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <Badge className="mb-4">{itinerary.status}</Badge>
            <h1 className="text-2xl sm:text-4xl font-bold mb-2">{itinerary.title}</h1>
            <div className="flex flex-wrap items-center gap-4 text-muted-foreground mb-6">
              {itinerary.destination_name && (
                <span className="flex items-center gap-1">
                  <MapPin className="h-4 w-4" />
                  {itinerary.destination_name}
                </span>
              )}
              {itinerary.duration_days && (
                <span className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  {itinerary.duration_days} days
                </span>
              )}
              {itinerary.budget && (
                <span className="flex items-center gap-1">
                  <IndianRupee className="h-4 w-4" />
                  ₹{itinerary.budget.toLocaleString()}
                </span>
              )}
              {itinerary.ai_generated && (
                <Badge variant="outline" className="bg-primary/10 text-primary">
                  <Brain className="h-3 w-3 mr-1" />
                  AI Generated
                </Badge>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-3 mb-6">
              <ExportPDF itineraryId={itinerary.id} itineraryTitle={itinerary.title} />
              {userFamilyGroupId && (
                <JoinSharedGroupDialog 
                  familyGroupId={userFamilyGroupId} 
                  onJoined={setSharedGroupId}
                />
              )}
            </div>

            {/* Weather for destination */}
            {destination && (
              <WeatherWidget
                latitude={destination.latitude}
                longitude={destination.longitude}
                name={destination.name}
              />
            )}

            {/* Trip Countdown */}
            {itinerary.start_date && (
              <div className="mt-4">
                <TripCountdown
                  startDate={itinerary.start_date}
                  tripName={itinerary.destination_name || itinerary.title}
                />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="py-12">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <Tabs defaultValue="itinerary" className="space-y-6">
              <TabsList className="grid w-full grid-cols-3 sm:grid-cols-6 h-auto">
                <TabsTrigger value="itinerary" className="text-xs sm:text-sm py-2">📋 Itinerary</TabsTrigger>
                <TabsTrigger value="hotels" className="text-xs sm:text-sm py-2">🏨 Hotels</TabsTrigger>
                <TabsTrigger value="transport" className="text-xs sm:text-sm py-2">🚆 Transport</TabsTrigger>
                <TabsTrigger value="relatives" className="text-xs sm:text-sm py-2">👨‍👩‍👧‍👦 Relatives</TabsTrigger>
                <TabsTrigger value="insights" className="text-xs sm:text-sm py-2">🧠 Insights</TabsTrigger>
                <TabsTrigger value="dynamic" className="text-xs sm:text-sm py-2">📊 Analysis</TabsTrigger>
              </TabsList>

              {/* Day-by-Day Itinerary with Checkboxes */}
              <TabsContent value="itinerary" className="space-y-6">
                {/* Activity Progress Tracker */}
                {totalActivities > 0 && (
                  <ActivityProgressTracker
                    itineraryId={itinerary.id}
                    totalActivities={totalActivities}
                  />
                )}

                <Card className="p-4 bg-primary/5 border-primary/20">
                  <div className="flex items-center gap-2 text-sm">
                    <span className="text-primary font-medium">✨ Pro Tip:</span>
                    <span className="text-muted-foreground">
                      Check off places as you visit them! Each activity includes local food recommendations.
                    </span>
                  </div>
                </Card>

                {itinerary.itinerary_days
                  ?.sort((a: any, b: any) => a.day_number - b.day_number)
                  .map((day: any) => (
                    <Card key={day.id} className="overflow-hidden">
                      <CardHeader className="bg-gradient-to-r from-primary/5 to-secondary/5">
                        <CardTitle className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-gradient-primary flex items-center justify-center text-sm font-bold text-primary-foreground">
                            {day.day_number}
                          </div>
                          <div>
                            <span>{day.title || `Day ${day.day_number}`}</span>
                            {day.date && (
                              <span className="text-sm font-normal text-muted-foreground ml-2">
                                {new Date(day.date).toLocaleDateString("en-IN", {
                                  weekday: "short",
                                  month: "short",
                                  day: "numeric",
                                })}
                              </span>
                            )}
                          </div>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="p-6">
                        {day.description && (
                          <p className="text-muted-foreground mb-4">{day.description}</p>
                        )}
                        {day.activities?.length > 0 && (
                          <div className="space-y-3">
                            {day.activities
                              .sort((a: any, b: any) => a.order_index - b.order_index)
                                 .map((act: any, idx: number) => (
                                <ActivityCheckbox
                                  key={act.id}
                                  activity={act}
                                  index={idx}
                                  destinationName={itinerary.destination_name || undefined}
                                  itineraryId={itinerary.id}
                                />
                              ))}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
              </TabsContent>

              {/* Transport Booking */}
              <TabsContent value="transport">
                <TransportBooking destination={itinerary.destination_name || "Destination"} />
              </TabsContent>

              {/* Hotels */}
              <TabsContent value="hotels">
                <NearbyHotels
                  hotels={aiExplanation?.hotels || []}
                  destination={itinerary.destination_name || undefined}
                />
              </TabsContent>

              {/* Relatives Communication - Optional Feature */}
              <TabsContent value="relatives" className="space-y-6">
                <Card className="p-4 bg-muted/50 border-dashed">
                  <div className="flex items-center gap-2 text-sm">
                    <Users className="h-4 w-4 text-primary" />
                    <span className="text-muted-foreground">
                      <strong>Optional:</strong> Connect with relatives traveling to the same destination for coordination and safety.
                    </span>
                  </div>
                </Card>

                {userFamilyGroupId && (
                  <SharedTripToggle
                    itineraryId={itinerary.id}
                    tripName={itinerary.title || itinerary.destination_name || "Trip"}
                    destinationName={itinerary.destination_name || undefined}
                    familyGroupId={userFamilyGroupId}
                    onSharedGroupCreated={(id) => setSharedGroupId(id || "")}
                  />
                )}

                {sharedGroupId && (
                  <div className="space-y-4">
                    <div className="flex justify-end">
                      <Button asChild variant="outline" size="sm" className="gap-2">
                        <Link to={`/shared-trip/${sharedGroupId}`}>
                          <Users className="h-4 w-4" />
                          Open Full View
                        </Link>
                      </Button>
                    </div>
                    <div className="grid md:grid-cols-3 gap-6">
                      <div className="md:col-span-2">
                        <SharedTripChat 
                          sharedGroupId={sharedGroupId}
                          tripName={itinerary.destination_name || "Trip"}
                        />
                      </div>
                      <div>
                        <SharedGroupInviteCode sharedGroupId={sharedGroupId} />
                      </div>
                    </div>
                  </div>
                )}

                {!userFamilyGroupId && (
                  <CreateFamilyGroup onCreated={(groupId) => setUserFamilyGroupId(groupId)} />
                )}
              </TabsContent>

              {/* AI Insights - Static */}
              <TabsContent value="insights">
                {aiExplanation ? (
                  <AIExplainability explanation={aiExplanation.explanation || aiExplanation} />
                ) : (
                  <Card className="p-8 text-center">
                    <p className="text-muted-foreground">
                      AI insights not available for this itinerary.
                    </p>
                  </Card>
                )}
              </TabsContent>

              {/* Dynamic AI Analysis */}
              <TabsContent value="dynamic">
                <DynamicAIInsights 
                  text={`${itinerary.title || ''} ${itinerary.description || ''} ${aiExplanation?.reasoning || ''} ${aiExplanation?.highlights?.join(' ') || ''} ${aiExplanation?.tips?.join(' ') || ''}`}
                  destinationName={itinerary.destination_name || undefined}
                />
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}