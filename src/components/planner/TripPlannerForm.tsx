import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { CalendarIcon, Sparkles, Loader2, MapPin, IndianRupee, Users, Mic, MicOff } from "lucide-react";
import { format, differenceInDays, addDays } from "date-fns";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface TripPlannerFormProps {
  destinations: Array<{ id: string; name: string; region: string | null }>;
  preSelectedDestination?: string;
}

const travelStyles = [
  { value: "adventure", label: "Adventure", emoji: "🏔️" },
  { value: "cultural", label: "Cultural", emoji: "🏛️" },
  { value: "relaxation", label: "Relaxation", emoji: "🌴" },
  { value: "spiritual", label: "Spiritual", emoji: "🙏" },
  { value: "wildlife", label: "Wildlife", emoji: "🦁" },
  { value: "romantic", label: "Romantic", emoji: "💑" },
  { value: "family", label: "Family", emoji: "👨‍👩‍👧‍👦" },
  { value: "budget", label: "Budget", emoji: "💰" },
  { value: "luxury", label: "Luxury", emoji: "✨" },
];

export function TripPlannerForm({ destinations, preSelectedDestination }: TripPlannerFormProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [startDate, setStartDate] = useState<Date>();
  const [endDate, setEndDate] = useState<Date>();
  const [formData, setFormData] = useState({
    destination: preSelectedDestination || "",
    title: "",
    description: "",
    travelStyle: "",
    budget: [25000],
    travelers: "2",
    interests: [] as string[],
  });

  const duration = startDate && endDate ? differenceInDays(endDate, startDate) + 1 : 0;

  const [listening, setListening] = useState(false);
  const [voiceLang, setVoiceLang] = useState<string>("en-IN");
  const [translating, setTranslating] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const voiceLanguages = [
    { code: "en-IN", label: "English", short: "EN" },
    { code: "hi-IN", label: "हिन्दी Hindi", short: "हि" },
    { code: "te-IN", label: "తెలుగు Telugu", short: "తె" },
    { code: "ta-IN", label: "தமிழ் Tamil", short: "த" },
    { code: "kn-IN", label: "ಕನ್ನಡ Kannada", short: "ಕ" },
    { code: "ml-IN", label: "മലയാളം Malayalam", short: "മ" },
  ];

  const applyTranscript = (transcript: string) => {
    setFormData((prev) => ({
      ...prev,
      description: prev.description ? `${prev.description} ${transcript}` : transcript,
    }));
    const lower = transcript.toLowerCase();
    const match = destinations.find((d) => lower.includes(d.name.toLowerCase()));
    if (match) {
      setFormData((prev) => ({ ...prev, destination: match.id }));
      toast.success(`Destination set to ${match.name}`);
    }
  };

  const blobToBase64 = (blob: Blob): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        resolve(result.split(",")[1] || "");
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });

  const startAudioRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : "audio/webm";
      const recorder = new MediaRecorder(stream, { mimeType });
      audioChunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        setListening(false);
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        if (blob.size < 500) {
          toast.error("No audio captured. Please try again.");
          return;
        }
        try {
          setTranslating(true);
          toast.info("Transcribing & translating…");
          const audioBase64 = await blobToBase64(blob);
          const sourceLanguage = voiceLang.split("-")[0];
          const { data, error } = await supabase.functions.invoke("translate-voice", {
            body: { audioBase64, mimeType, sourceLanguage },
          });
          if (error) throw error;
          const translated = (data?.translated || "").trim();
          if (!translated) {
            toast.error("Could not understand audio. Please speak clearly.");
            return;
          }
          applyTranscript(translated);
          if (data?.transcript) {
            toast.success(`Heard: "${data.transcript.slice(0, 50)}…"`);
          } else {
            toast.success("Translated and added");
          }
        } catch (e: any) {
          console.error(e);
          toast.error("Transcription failed. Please try again.");
        } finally {
          setTranslating(false);
        }
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setListening(true);
      const lang = voiceLanguages.find((l) => l.code === voiceLang)?.label || "your language";
      toast.info(`Recording in ${lang}… Tap Stop when done.`);
    } catch (e) {
      console.error(e);
      toast.error("Microphone permission denied.");
    }
  };

  const stopAudioRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
  };

  const startVoiceInput = () => {
    // For non-English, record actual audio and send to Gemini (much more accurate
    // for Indian languages than the browser's Web Speech API).
    if (!voiceLang.startsWith("en")) {
      startAudioRecording();
      return;
    }

    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      toast.error("Voice input is not supported in this browser. Try Chrome.");
      return;
    }
    const recognition = new SR();
    recognition.lang = voiceLang;
    recognition.interimResults = false;
    recognition.continuous = false;
    recognition.onstart = () => {
      setListening(true);
      toast.info("Listening in English…");
    };
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      applyTranscript(transcript);
    };
    recognition.onerror = () => toast.error("Couldn't capture voice. Please try again.");
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  const handleGenerateItinerary = async () => {
    if (!user) {
      toast.error("Please sign in to create an itinerary");
      navigate("/login");
      return;
    }

    if (!formData.destination || !startDate || !endDate) {
      toast.error("Please fill in destination and dates");
      return;
    }

    setLoading(true);
    try {
      const selectedDest = destinations.find((d) => d.id === formData.destination);
      
      // Create the itinerary
      const { data: itinerary, error } = await supabase
        .from("itineraries")
        .insert({
          user_id: user.id,
          title: formData.title || `Trip to ${selectedDest?.name}`,
          description: formData.description,
          destination_id: formData.destination,
          destination_name: selectedDest?.name,
          start_date: format(startDate, "yyyy-MM-dd"),
          end_date: format(endDate, "yyyy-MM-dd"),
          duration_days: duration,
          budget: formData.budget[0],
          travel_style: formData.travelStyle,
          status: "planned",
          ai_generated: true,
        })
        .select()
        .single();

      if (error) throw error;

      // Generate AI itinerary using edge function
      const { data: aiResponse, error: aiError } = await supabase.functions.invoke("generate-itinerary", {
        body: {
          destination: selectedDest?.name,
          duration,
          travelStyle: formData.travelStyle,
          budget: formData.budget[0],
          interests: formData.interests,
          startDate: format(startDate, "yyyy-MM-dd"),
        },
      });

      if (aiError) {
        console.error("AI generation error:", aiError);
        toast.warning("Itinerary created! AI suggestions will be added soon.");
      } else if (aiResponse?.days) {
        // Save generated days
        for (const day of aiResponse.days) {
          const dayNumber = day.dayNumber || day.day_number || day.day || 1;
          const dayTitle = day.title || day.theme || day.location || `Day ${dayNumber}`;
          const dayDesc = day.description || day.location || "";
          
          const { data: dayData } = await supabase
            .from("itinerary_days")
            .insert({
              itinerary_id: itinerary.id,
              day_number: dayNumber,
              title: dayTitle,
              description: dayDesc,
              date: format(addDays(startDate, dayNumber - 1), "yyyy-MM-dd"),
            })
            .select()
            .single();

          if (dayData && day.activities) {
            for (let i = 0; i < day.activities.length; i++) {
              const act = day.activities[i];
              const actTitle = act.title || act.activity || act.name || "Activity";
              const actDesc = act.description || "";
              const actLocation = act.location || "";
              const actCost = typeof act.cost === "number" ? act.cost : null;
              const actDuration = act.durationMinutes || act.duration_minutes || act.duration || null;
              const actCategory = act.category || act.type || null;
              
              await supabase.from("activities").insert({
                itinerary_day_id: dayData.id,
                title: actTitle,
                description: actDesc,
                location: actLocation,
                duration_minutes: actDuration,
                category: actCategory,
                cost: actCost,
                start_time: act.time || act.start_time || null,
                order_index: i,
              });
            }
          }
        }

        // Update itinerary with full AI response (transport + explanation)
        await supabase
          .from("itineraries")
          .update({ 
            ai_explanation: {
              transport: aiResponse.transport,
              explanation: aiResponse.explanation,
              hotels: aiResponse.hotels || [],
            }
          })
          .eq("id", itinerary.id);
      }

      toast.success("Itinerary created successfully!");
      navigate(`/itineraries/${itinerary.id}`);
    } catch (error: any) {
      console.error("Error:", error);
      toast.error(error.message || "Failed to create itinerary");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="border-border/50 shadow-soft">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          Plan Your Perfect Trip
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Destination */}
        <div className="space-y-2">
          <Label htmlFor="destination" className="flex items-center gap-2">
            <MapPin className="h-4 w-4" />
            Where do you want to go?
          </Label>
          <Select
            value={formData.destination}
            onValueChange={(value) => setFormData({ ...formData, destination: value })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select a destination" />
            </SelectTrigger>
            <SelectContent>
              {destinations.map((dest) => (
                <SelectItem key={dest.id} value={dest.id}>
                  {dest.name}{dest.region && `, ${dest.region}`}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Trip Title */}
        <div className="space-y-2">
          <Label htmlFor="title">Trip Name (optional)</Label>
          <Input
            id="title"
            placeholder="e.g., Rajasthan Royal Adventure"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          />
        </div>

        {/* Dates */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Start Date</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !startDate && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {startDate ? format(startDate, "PPP") : "Pick a date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={startDate}
                  onSelect={setStartDate}
                  disabled={(date) => date < new Date()}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>

          <div className="space-y-2">
            <Label>End Date</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !endDate && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {endDate ? format(endDate, "PPP") : "Pick a date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={endDate}
                  onSelect={setEndDate}
                  disabled={(date) => date < (startDate || new Date())}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>
        </div>

        {duration > 0 && (
          <Badge variant="secondary" className="text-sm">
            {duration} {duration === 1 ? "day" : "days"} trip
          </Badge>
        )}

        {/* Travel Style */}
        <div className="space-y-3">
          <Label>Travel Style</Label>
          <div className="flex flex-wrap gap-2">
            {travelStyles.map((style) => (
              <Button
                key={style.value}
                type="button"
                variant={formData.travelStyle === style.value ? "default" : "outline"}
                size="sm"
                onClick={() => setFormData({ ...formData, travelStyle: style.value })}
                className={formData.travelStyle === style.value ? "bg-gradient-primary" : ""}
              >
                {style.emoji} {style.label}
              </Button>
            ))}
          </div>
        </div>

        {/* Budget */}
        <div className="space-y-3">
          <Label className="flex items-center gap-2">
            <IndianRupee className="h-4 w-4" />
            Budget: ₹{formData.budget[0].toLocaleString()}
          </Label>
          <Slider
            value={formData.budget}
            onValueChange={(value) => setFormData({ ...formData, budget: value })}
            max={200000}
            min={5000}
            step={5000}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>₹5,000</span>
            <span>₹2,00,000+</span>
          </div>
        </div>

        {/* Travelers */}
        <div className="space-y-2">
          <Label className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            Number of Travelers
          </Label>
          <Select
            value={formData.travelers}
            onValueChange={(value) => setFormData({ ...formData, travelers: value })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1">Solo Traveler</SelectItem>
              <SelectItem value="2">2 Travelers</SelectItem>
              <SelectItem value="3">3 Travelers</SelectItem>
              <SelectItem value="4">4 Travelers</SelectItem>
              <SelectItem value="5+">5+ Travelers</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Description */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="description">Any special requests? (optional)</Label>
            <div className="flex items-center gap-2">
              <Select value={voiceLang} onValueChange={setVoiceLang}>
                <SelectTrigger className="h-9 w-[140px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {voiceLanguages.map((l) => (
                    <SelectItem key={l.code} value={l.code}>
                      {l.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                type="button"
                variant={listening ? "default" : "outline"}
                size="sm"
                onClick={listening ? stopAudioRecording : startVoiceInput}
                disabled={translating}
                className="gap-2"
              >
                {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                {listening ? "Stop" : translating ? "Translating…" : "Speak"}
              </Button>
            </div>
          </div>
          <Textarea
            id="description"
            placeholder="Tell us about your preferences, must-see places, dietary requirements..."
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            rows={3}
          />
          <p className="text-xs text-muted-foreground">
            🎙️ Choose your language and tap "Speak". Supports Hindi, Telugu, Tamil, Kannada, Malayalam & English — auto-translated to English for the AI.
          </p>
        </div>

        <Button
          onClick={handleGenerateItinerary}
          disabled={loading || !formData.destination || !startDate || !endDate}
          className="w-full bg-gradient-primary hover:opacity-90 shadow-glow-primary h-12 text-lg"
        >
          {loading ? (
            <>
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              Creating your itinerary...
            </>
          ) : (
            <>
              <Sparkles className="mr-2 h-5 w-5" />
              Generate AI Itinerary
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
