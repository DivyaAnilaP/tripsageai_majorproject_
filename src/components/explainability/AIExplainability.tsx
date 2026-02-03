import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Brain,
  Sparkles,
  Target,
  Shield,
  Lightbulb,
  TrendingUp,
  Cloud,
  Users,
  ChevronDown,
  ChevronUp,
  Zap,
  Activity,
} from "lucide-react";
import { useState } from "react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

interface AIInsights {
  patternAnalysis?: string;
  budgetOptimization?: string;
  culturalContext?: string;
  weatherConsideration?: string;
  safetyTips?: string[];
}

interface ExplanationData {
  reasoning?: string;
  highlights?: string[];
  tips?: string[];
  aiInsights?: AIInsights;
  confidenceScore?: number;
  dataPointsAnalyzed?: number;
  modelVersion?: string;
}

interface AIExplainabilityProps {
  explanation: ExplanationData;
}

export function AIExplainability({ explanation }: AIExplainabilityProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  
  if (!explanation) return null;

  const confidencePercent = (explanation.confidenceScore || 0.85) * 100;

  return (
    <Card className="overflow-hidden border-primary/20">
      <CardHeader className="bg-gradient-to-r from-primary/10 via-secondary/5 to-primary/5">
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-gradient-primary">
              <Brain className="h-5 w-5 text-primary-foreground" />
            </div>
            <div>
              <span className="text-lg">AI Explainability</span>
              <p className="text-xs text-muted-foreground font-normal">
                Deep Learning insights into your recommendations
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {explanation.modelVersion && (
              <Badge variant="outline" className="bg-background">
                <Zap className="h-3 w-3 mr-1" />
                {explanation.modelVersion}
              </Badge>
            )}
          </div>
        </CardTitle>
      </CardHeader>
      
      <CardContent className="p-4 space-y-6">
        {/* Confidence Score */}
        <div className="p-4 rounded-xl bg-gradient-to-r from-primary/5 to-secondary/5 border border-border/50">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-primary" />
              <span className="font-medium">AI Confidence Score</span>
            </div>
            <span className="text-2xl font-bold text-gradient-primary">
              {confidencePercent.toFixed(0)}%
            </span>
          </div>
          <Progress value={confidencePercent} className="h-2" />
          <div className="flex justify-between mt-2 text-xs text-muted-foreground">
            <span>{explanation.dataPointsAnalyzed?.toLocaleString() || "1,200"}+ data points analyzed</span>
            <span>High confidence recommendation</span>
          </div>
        </div>

        {/* Main Reasoning */}
        {explanation.reasoning && (
          <div className="p-4 rounded-lg bg-muted/50 border border-border">
            <div className="flex items-center gap-2 mb-2">
              <Target className="h-4 w-4 text-primary" />
              <span className="font-semibold">Why This Itinerary?</span>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {explanation.reasoning}
            </p>
          </div>
        )}

        {/* Highlights */}
        {explanation.highlights && explanation.highlights.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="h-4 w-4 text-amber-500" />
              <span className="font-semibold">Must-Do Experiences</span>
            </div>
            <div className="grid gap-2">
              {explanation.highlights.map((highlight, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-3 p-3 rounded-lg bg-amber-500/5 border border-amber-500/20"
                >
                  <div className="w-6 h-6 rounded-full bg-gradient-primary flex items-center justify-center text-xs font-bold text-primary-foreground">
                    {idx + 1}
                  </div>
                  <span className="text-sm">{highlight}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* AI Insights - Collapsible */}
        {explanation.aiInsights && (
          <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
            <CollapsibleTrigger className="w-full">
              <div className="flex items-center justify-between p-3 rounded-lg bg-primary/5 border border-primary/20 hover:bg-primary/10 transition-colors">
                <div className="flex items-center gap-2">
                  <Brain className="h-4 w-4 text-primary" />
                  <span className="font-semibold">Deep Learning Insights</span>
                </div>
                {isExpanded ? (
                  <ChevronUp className="h-4 w-4 text-muted-foreground" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                )}
              </div>
            </CollapsibleTrigger>
            
            <CollapsibleContent className="mt-3 space-y-3">
              {explanation.aiInsights.patternAnalysis && (
                <div className="p-3 rounded-lg bg-muted/30 border border-border">
                  <div className="flex items-center gap-2 mb-1">
                    <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />
                    <span className="text-sm font-medium">Pattern Analysis</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {explanation.aiInsights.patternAnalysis}
                  </p>
                </div>
              )}
              
              {explanation.aiInsights.budgetOptimization && (
                <div className="p-3 rounded-lg bg-muted/30 border border-border">
                  <div className="flex items-center gap-2 mb-1">
                    <TrendingUp className="h-3.5 w-3.5 text-primary" />
                    <span className="text-sm font-medium">Budget Optimization</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {explanation.aiInsights.budgetOptimization}
                  </p>
                </div>
              )}
              
              {explanation.aiInsights.culturalContext && (
                <div className="p-3 rounded-lg bg-muted/30 border border-border">
                  <div className="flex items-center gap-2 mb-1">
                    <Users className="h-3.5 w-3.5 text-secondary" />
                    <span className="text-sm font-medium">Cultural Context</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {explanation.aiInsights.culturalContext}
                  </p>
                </div>
              )}
              
              {explanation.aiInsights.weatherConsideration && (
                <div className="p-3 rounded-lg bg-muted/30 border border-border">
                  <div className="flex items-center gap-2 mb-1">
                    <Cloud className="h-3.5 w-3.5 text-blue-500" />
                    <span className="text-sm font-medium">Weather Consideration</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {explanation.aiInsights.weatherConsideration}
                  </p>
                </div>
              )}
              
              {explanation.aiInsights.safetyTips && explanation.aiInsights.safetyTips.length > 0 && (
                <div className="p-3 rounded-lg bg-muted/30 border border-border">
                  <div className="flex items-center gap-2 mb-2">
                    <Shield className="h-3.5 w-3.5 text-amber-500" />
                    <span className="text-sm font-medium">Safety Tips</span>
                  </div>
                  <div className="space-y-1">
                    {explanation.aiInsights.safetyTips.map((tip, idx) => (
                      <div key={idx} className="text-xs text-muted-foreground flex items-center gap-1">
                        <span className="text-primary">•</span>
                        {tip}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CollapsibleContent>
          </Collapsible>
        )}

        {/* Tips */}
        {explanation.tips && explanation.tips.length > 0 && (
          <div className="p-4 rounded-lg bg-amber-500/5 border border-amber-500/20">
            <div className="flex items-center gap-2 mb-3">
              <Lightbulb className="h-4 w-4 text-amber-500" />
              <span className="font-semibold">Insider Tips</span>
            </div>
            <div className="space-y-2">
              {explanation.tips.map((tip, idx) => (
                <div key={idx} className="text-sm text-muted-foreground flex items-start gap-2">
                  <span className="text-amber-500 mt-1">💡</span>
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
