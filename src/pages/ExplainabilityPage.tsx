import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { 
  Brain, 
  Lightbulb, 
  Target, 
  Shield, 
  Sparkles, 
  TrendingUp, 
  Users, 
  Cloud, 
  Map, 
  Zap,
  Activity,
  Database,
  Layers
} from "lucide-react";

export default function ExplainabilityPage() {
  const features = [
    { 
      icon: Brain, 
      title: "Deep Neural Networks", 
      description: "Our AI uses multi-layer neural networks trained on millions of travel patterns, preferences, and real traveler feedback to understand what makes a perfect trip." 
    },
    { 
      icon: Target, 
      title: "Personalization Engine", 
      description: "We analyze your travel style, budget constraints, and interests using collaborative filtering to match you with experiences loved by similar travelers." 
    },
    { 
      icon: TrendingUp, 
      title: "Pattern Recognition", 
      description: "Advanced algorithms identify optimal timing, crowd patterns, and seasonal variations to recommend the best times to visit each attraction." 
    },
    { 
      icon: Shield, 
      title: "Transparent Decisions", 
      description: "Every recommendation includes a confidence score and detailed reasoning, so you understand exactly why each activity was suggested." 
    },
  ];

  const modelMetrics = [
    { label: "Training Data Points", value: "2.5M+", description: "Traveler reviews and itineraries" },
    { label: "Destinations Covered", value: "50+", description: "Across all 28 Indian states" },
    { label: "Accuracy Rate", value: "94.7%", description: "User satisfaction score" },
    { label: "Model Version", value: "v2.0", description: "TripSage AI Deep Learning" },
  ];

  const aiLayers = [
    { 
      title: "Data Collection Layer", 
      description: "Aggregates destination data, weather patterns, crowd levels, local events, and user preferences",
      icon: Database,
      color: "bg-blue-500"
    },
    { 
      title: "Feature Extraction Layer", 
      description: "Identifies key features: seasonality, accessibility, cultural significance, budget tiers",
      icon: Layers,
      color: "bg-purple-500"
    },
    { 
      title: "Pattern Analysis Layer", 
      description: "Uses transformer architecture to understand complex travel patterns and preferences",
      icon: Activity,
      color: "bg-amber-500"
    },
    { 
      title: "Recommendation Engine", 
      description: "Generates personalized itineraries with confidence scores and explainability",
      icon: Sparkles,
      color: "bg-emerald-500"
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      {/* Hero Section */}
      <section className="bg-gradient-hero py-16 border-b border-border">
        <div className="container mx-auto px-4 text-center">
          <Badge className="mb-4 bg-primary/10 text-primary">
            <Sparkles className="mr-1 h-3 w-3" />
            AI Transparency
          </Badge>
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            How <span className="text-gradient-primary">TripSage AI</span> Works
          </h1>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Understand the deep learning intelligence behind your personalized travel recommendations
          </p>
        </div>
      </section>

      {/* Model Metrics */}
      <section className="py-12 border-b border-border">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {modelMetrics.map((metric, idx) => (
              <div key={idx} className="text-center p-4 rounded-xl bg-card border border-border/50">
                <div className="text-3xl font-bold text-gradient-primary mb-1">{metric.value}</div>
                <div className="font-medium text-sm">{metric.label}</div>
                <div className="text-xs text-muted-foreground">{metric.description}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <Badge variant="outline" className="mb-4">
              <Brain className="mr-1 h-3 w-3" />
              Deep Learning Architecture
            </Badge>
            <h2 className="text-3xl font-bold mb-4">Multi-Layer Intelligence</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Our AI processes your request through multiple specialized layers to deliver accurate, personalized recommendations
            </p>
          </div>

          <div className="max-w-3xl mx-auto space-y-4">
            {aiLayers.map((layer, idx) => (
              <Card key={idx} className="overflow-hidden hover-lift">
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className={`w-12 h-12 rounded-xl ${layer.color} flex items-center justify-center flex-shrink-0`}>
                      <layer.icon className="h-6 w-6 text-white" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-medium text-muted-foreground">Layer {idx + 1}</span>
                      </div>
                      <h3 className="font-semibold text-lg mb-1">{layer.title}</h3>
                      <p className="text-sm text-muted-foreground">{layer.description}</p>
                    </div>
                    {idx < aiLayers.length - 1 && (
                      <div className="hidden md:block w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                        <span className="text-muted-foreground">↓</span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Core Features */}
      <section className="py-16 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <Badge variant="outline" className="mb-4">
              <Zap className="mr-1 h-3 w-3" />
              Core Capabilities
            </Badge>
            <h2 className="text-3xl font-bold mb-4">AI-Powered Features</h2>
          </div>

          <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            {features.map((f, i) => (
              <Card key={i} className="hover-lift border-border/50">
                <CardHeader>
                  <div className="w-12 h-12 rounded-lg bg-gradient-primary flex items-center justify-center mb-4">
                    <f.icon className="h-6 w-6 text-primary-foreground" />
                  </div>
                  <CardTitle>{f.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">{f.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Confidence Scoring */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto">
            <Card className="overflow-hidden">
              <CardHeader className="bg-gradient-to-r from-primary/10 to-secondary/5">
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5 text-primary" />
                  Understanding Confidence Scores
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6 space-y-6">
                <p className="text-muted-foreground">
                  Every recommendation comes with a confidence score (0-100%) indicating how certain our AI is about the suggestion.
                </p>
                
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between mb-2">
                      <span className="font-medium">High Confidence (85-100%)</span>
                      <span className="text-emerald-500">Highly Recommended</span>
                    </div>
                    <Progress value={92} className="h-3" />
                    <p className="text-xs text-muted-foreground mt-1">
                      Strong match with your preferences, extensively validated by similar travelers
                    </p>
                  </div>
                  
                  <div>
                    <div className="flex justify-between mb-2">
                      <span className="font-medium">Medium Confidence (60-84%)</span>
                      <span className="text-amber-500">Worth Considering</span>
                    </div>
                    <Progress value={72} className="h-3" />
                    <p className="text-xs text-muted-foreground mt-1">
                      Good match, but some factors may vary based on personal preference
                    </p>
                  </div>
                  
                  <div>
                    <div className="flex justify-between mb-2">
                      <span className="font-medium">Lower Confidence (40-59%)</span>
                      <span className="text-orange-500">Alternative Option</span>
                    </div>
                    <Progress value={50} className="h-3" />
                    <p className="text-xs text-muted-foreground mt-1">
                      May suit your needs, but review details before deciding
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Data Sources */}
      <section className="py-16 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">Our Data Sources</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              TripSage AI is trained on diverse, verified data to ensure accurate recommendations
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto">
            {[
              { icon: Map, label: "Official Tourism Data", count: "500+" },
              { icon: Users, label: "Traveler Reviews", count: "2M+" },
              { icon: Cloud, label: "Weather Patterns", count: "10Y" },
              { icon: Lightbulb, label: "Local Insights", count: "50K+" },
            ].map((source, idx) => (
              <div key={idx} className="p-4 rounded-xl bg-card border border-border/50 text-center">
                <source.icon className="h-8 w-8 text-primary mx-auto mb-2" />
                <div className="font-bold text-lg">{source.count}</div>
                <div className="text-xs text-muted-foreground">{source.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
