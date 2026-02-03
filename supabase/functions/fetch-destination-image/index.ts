import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { query, destinationName } = await req.json();
    
    const consumerKey = Deno.env.get('SHUTTERSTOCK_CONSUMER_KEY');
    const consumerSecret = Deno.env.get('SHUTTERSTOCK_CONSUMER_SECRET');

    if (!consumerKey || !consumerSecret) {
      console.error('Shutterstock API keys not configured');
      return new Response(
        JSON.stringify({ error: 'Shutterstock API keys not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create Basic Auth header
    const credentials = btoa(`${consumerKey}:${consumerSecret}`);
    
    // Search for images related to the destination
    const searchQuery = query || `${destinationName} India landmark tourism`;
    console.log('Searching Shutterstock for:', searchQuery);

    const searchUrl = new URL('https://api.shutterstock.com/v2/images/search');
    searchUrl.searchParams.set('query', searchQuery);
    searchUrl.searchParams.set('per_page', '10');
    searchUrl.searchParams.set('sort', 'relevance');
    searchUrl.searchParams.set('image_type', 'photo');
    searchUrl.searchParams.set('safe', 'true');

    const response = await fetch(searchUrl.toString(), {
      method: 'GET',
      headers: {
        'Authorization': `Basic ${credentials}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Shutterstock API error:', response.status, errorText);
      return new Response(
        JSON.stringify({ error: `Shutterstock API error: ${response.status}` }),
        { status: response.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const data = await response.json();
    console.log(`Found ${data.data?.length || 0} images for "${searchQuery}"`);

    // Return the preview URLs (free to use for display)
    const images = data.data?.map((image: any) => ({
      id: image.id,
      description: image.description,
      preview_url: image.assets?.preview?.url || image.assets?.large_thumb?.url,
      thumb_url: image.assets?.large_thumb?.url || image.assets?.small_thumb?.url,
    })) || [];

    return new Response(
      JSON.stringify({ 
        success: true, 
        images,
        query: searchQuery 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    console.error('Error fetching images:', error);
    const errorMessage = error instanceof Error ? error.message : 'Failed to fetch images';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
