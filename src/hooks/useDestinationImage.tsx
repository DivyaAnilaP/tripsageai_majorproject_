import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

interface ShutterstockImage {
  id: string;
  description: string;
  preview_url: string;
  thumb_url: string;
}

// Cache to avoid repeated API calls for same destination
const imageCache: Record<string, string> = {};

export function useDestinationImage(destinationName: string, fallbackUrl?: string | null) {
  const [imageUrl, setImageUrl] = useState<string>(fallbackUrl || "/placeholder.svg");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // If we have a valid fallback URL that's not placeholder, use it
    if (fallbackUrl && fallbackUrl !== "/placeholder.svg" && !fallbackUrl.includes("placeholder")) {
      setImageUrl(fallbackUrl);
      return;
    }

    // Check cache first
    if (imageCache[destinationName]) {
      setImageUrl(imageCache[destinationName]);
      return;
    }

    const fetchImage = async () => {
      setLoading(true);
      setError(null);

      try {
        const { data, error: fnError } = await supabase.functions.invoke('fetch-destination-image', {
          body: { 
            destinationName,
            query: `${destinationName} India tourism landmark`
          }
        });

        if (fnError) {
          console.error('Error fetching destination image:', fnError);
          setError(fnError.message);
          return;
        }

        if (data?.success && data.images?.length > 0) {
          const bestImage = data.images[0];
          const url = bestImage.preview_url || bestImage.thumb_url;
          if (url) {
            imageCache[destinationName] = url;
            setImageUrl(url);
          }
        }
      } catch (err) {
        console.error('Failed to fetch destination image:', err);
        setError(err instanceof Error ? err.message : 'Failed to fetch image');
      } finally {
        setLoading(false);
      }
    };

    fetchImage();
  }, [destinationName, fallbackUrl]);

  return { imageUrl, loading, error };
}
