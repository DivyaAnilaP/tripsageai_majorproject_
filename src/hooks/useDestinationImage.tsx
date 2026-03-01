import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";

// Cache to avoid repeated API calls for same destination
const imageCache: Record<string, string> = {};
// Track in-flight requests to avoid duplicates
const pendingRequests: Record<string, Promise<string | null>> = {};

function isValidUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  if (url === "/placeholder.svg" || url.includes("placeholder")) return false;
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

async function validateImageUrl(url: string): Promise<boolean> {
  try {
    const response = await fetch(url, { method: 'HEAD', mode: 'no-cors' });
    // no-cors always returns opaque response, so we just check it doesn't throw
    return true;
  } catch {
    return false;
  }
}

async function generateAIImage(destinationName: string, destinationId?: string): Promise<string | null> {
  try {
    const { data, error } = await supabase.functions.invoke('generate-destination-image', {
      body: { destinationName, destinationId }
    });

    if (error) {
      console.error('AI image generation error:', error);
      return null;
    }

    if (data?.success && data?.imageUrl) {
      return data.imageUrl;
    }
    return null;
  } catch (err) {
    console.error('Failed to generate AI image:', err);
    return null;
  }
}

export function useDestinationImage(
  destinationName: string,
  fallbackUrl?: string | null,
  destinationId?: string
) {
  const [imageUrl, setImageUrl] = useState<string>("/placeholder.svg");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  useEffect(() => {
    let cancelled = false;

    const resolveImage = async () => {
      setLoading(true);
      setError(null);

      // 1. Check cache first
      if (imageCache[destinationName]) {
        setImageUrl(imageCache[destinationName]);
        setLoading(false);
        return;
      }

      // 2. Try the database URL if it looks valid
      if (isValidUrl(fallbackUrl)) {
        imageCache[destinationName] = fallbackUrl!;
        setImageUrl(fallbackUrl!);
        setLoading(false);
        return;
      }

      // 3. Generate via AI (deduplicate concurrent requests)
      if (!pendingRequests[destinationName]) {
        pendingRequests[destinationName] = generateAIImage(destinationName, destinationId)
          .finally(() => {
            delete pendingRequests[destinationName];
          });
      }

      const aiUrl = await pendingRequests[destinationName];

      if (cancelled || !mountedRef.current) return;

      if (aiUrl) {
        imageCache[destinationName] = aiUrl;
        setImageUrl(aiUrl);
      }

      setLoading(false);
    };

    resolveImage();

    return () => { cancelled = true; };
  }, [destinationName, fallbackUrl, destinationId]);

  return { imageUrl, loading, error };
}
