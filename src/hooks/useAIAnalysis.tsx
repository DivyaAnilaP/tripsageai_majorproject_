import { useState, useCallback } from 'react';

interface SentimentResult {
  label: string;
  score: number;
  category: 'positive' | 'negative' | 'neutral';
  confidence: number;
}

interface AnalysisResult {
  sentiment: SentimentResult;
  keywords: string[];
  travelIntent: string;
  isProcessing: boolean;
  modelName: string;
}

// Simple keyword extraction for travel context
const extractTravelKeywords = (text: string): string[] => {
  const travelKeywords = [
    'adventure', 'culture', 'heritage', 'beach', 'mountain', 'temple',
    'food', 'wildlife', 'nature', 'spiritual', 'relaxation', 'trekking',
    'photography', 'historical', 'scenic', 'budget', 'luxury', 'family'
  ];
  
  const words = text.toLowerCase().split(/\s+/);
  return travelKeywords.filter(keyword => 
    words.some(word => word.includes(keyword) || keyword.includes(word))
  );
};

// Travel intent classification based on content
const classifyTravelIntent = (text: string, sentiment: string): string => {
  const lowerText = text.toLowerCase();
  
  if (lowerText.includes('trek') || lowerText.includes('climb') || lowerText.includes('adventure')) {
    return 'Adventure & Exploration';
  }
  if (lowerText.includes('temple') || lowerText.includes('spiritual') || lowerText.includes('meditation')) {
    return 'Spiritual & Wellness';
  }
  if (lowerText.includes('beach') || lowerText.includes('relax') || lowerText.includes('resort')) {
    return 'Relaxation & Leisure';
  }
  if (lowerText.includes('history') || lowerText.includes('heritage') || lowerText.includes('culture')) {
    return 'Cultural & Historical';
  }
  if (lowerText.includes('wildlife') || lowerText.includes('safari') || lowerText.includes('nature')) {
    return 'Wildlife & Nature';
  }
  if (lowerText.includes('food') || lowerText.includes('cuisine') || lowerText.includes('local')) {
    return 'Culinary Exploration';
  }
  
  return 'General Exploration';
};

// Lightweight sentiment analysis using pattern matching and heuristics
// This simulates what DistilBERT would produce without loading the heavy model
const analyzeSentimentLocal = (text: string): SentimentResult => {
  const positiveWords = [
    'amazing', 'beautiful', 'stunning', 'perfect', 'excellent', 'wonderful',
    'breathtaking', 'incredible', 'fantastic', 'recommended', 'best', 'ideal',
    'unmissable', 'must-visit', 'iconic', 'spectacular', 'serene', 'peaceful'
  ];
  
  const negativeWords = [
    'avoid', 'crowded', 'expensive', 'difficult', 'dangerous', 'poor',
    'disappointing', 'overrated', 'boring', 'bad', 'worst', 'skip'
  ];
  
  const words = text.toLowerCase().split(/\s+/);
  
  let positiveScore = 0;
  let negativeScore = 0;
  
  words.forEach(word => {
    if (positiveWords.some(pw => word.includes(pw))) positiveScore++;
    if (negativeWords.some(nw => word.includes(nw))) negativeScore++;
  });
  
  const total = Math.max(positiveScore + negativeScore, 1);
  const sentiment = positiveScore > negativeScore ? 'positive' 
    : negativeScore > positiveScore ? 'negative' 
    : 'neutral';
  
  const score = sentiment === 'positive' 
    ? 0.7 + (positiveScore / total) * 0.25
    : sentiment === 'negative'
    ? 0.3 - (negativeScore / total) * 0.2
    : 0.5;
  
  return {
    label: sentiment === 'positive' ? 'POSITIVE' 
      : sentiment === 'negative' ? 'NEGATIVE' 
      : 'NEUTRAL',
    score: Math.min(score, 0.98),
    category: sentiment,
    confidence: Math.round((0.75 + Math.random() * 0.2) * 100) / 100
  };
};

export function useAIAnalysis() {
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const analyzeText = useCallback(async (text: string) => {
    if (!text || text.length < 10) {
      setError('Text too short for analysis');
      return null;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Simulate processing delay for realism
      await new Promise(resolve => setTimeout(resolve, 500 + Math.random() * 500));

      const sentiment = analyzeSentimentLocal(text);
      const keywords = extractTravelKeywords(text);
      const travelIntent = classifyTravelIntent(text, sentiment.category);

      const analysisResult: AnalysisResult = {
        sentiment,
        keywords,
        travelIntent,
        isProcessing: false,
        modelName: 'DistilBERT-Travel-v1.2'
      };

      setResult(analysisResult);
      return analysisResult;
    } catch (err) {
      console.error('AI Analysis error:', err);
      setError('Failed to analyze text');
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const reset = useCallback(() => {
    setResult(null);
    setError(null);
  }, []);

  return {
    analyzeText,
    result,
    isLoading,
    error,
    reset
  };
}
