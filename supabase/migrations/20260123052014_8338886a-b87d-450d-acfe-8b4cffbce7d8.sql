-- Create profiles table for user information
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  full_name TEXT,
  avatar_url TEXT,
  bio TEXT,
  favorite_destinations TEXT[],
  travel_preferences JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Profiles RLS policies
CREATE POLICY "Users can view all profiles" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Create destinations table
CREATE TABLE public.destinations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  country TEXT NOT NULL,
  region TEXT,
  image_url TEXT,
  rating DECIMAL(2,1) DEFAULT 0,
  review_count INTEGER DEFAULT 0,
  highlights TEXT[],
  best_time_to_visit TEXT,
  average_budget DECIMAL(10,2),
  currency TEXT DEFAULT 'INR',
  latitude DECIMAL(10,7),
  longitude DECIMAL(10,7),
  tags TEXT[],
  is_featured BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on destinations (public read, admin write)
ALTER TABLE public.destinations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Destinations are viewable by everyone" ON public.destinations FOR SELECT USING (true);

-- Create itineraries table
CREATE TABLE public.itineraries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  destination_id UUID REFERENCES public.destinations(id),
  destination_name TEXT,
  start_date DATE,
  end_date DATE,
  duration_days INTEGER,
  budget DECIMAL(10,2),
  currency TEXT DEFAULT 'INR',
  travel_style TEXT,
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'planned', 'active', 'completed', 'cancelled')),
  is_public BOOLEAN DEFAULT false,
  cover_image_url TEXT,
  ai_generated BOOLEAN DEFAULT false,
  ai_explanation JSONB,
  likes_count INTEGER DEFAULT 0,
  views_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on itineraries
ALTER TABLE public.itineraries ENABLE ROW LEVEL SECURITY;

-- Itineraries RLS policies
CREATE POLICY "Users can view own itineraries" ON public.itineraries FOR SELECT USING (auth.uid() = user_id OR is_public = true);
CREATE POLICY "Users can create own itineraries" ON public.itineraries FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own itineraries" ON public.itineraries FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own itineraries" ON public.itineraries FOR DELETE USING (auth.uid() = user_id);

-- Create itinerary_days table
CREATE TABLE public.itinerary_days (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  itinerary_id UUID REFERENCES public.itineraries(id) ON DELETE CASCADE NOT NULL,
  day_number INTEGER NOT NULL,
  title TEXT,
  description TEXT,
  date DATE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on itinerary_days
ALTER TABLE public.itinerary_days ENABLE ROW LEVEL SECURITY;

-- Itinerary days policies
CREATE POLICY "Users can view itinerary days" ON public.itinerary_days FOR SELECT 
  USING (EXISTS (SELECT 1 FROM public.itineraries WHERE itineraries.id = itinerary_days.itinerary_id AND (itineraries.user_id = auth.uid() OR itineraries.is_public = true)));
CREATE POLICY "Users can manage own itinerary days" ON public.itinerary_days FOR ALL 
  USING (EXISTS (SELECT 1 FROM public.itineraries WHERE itineraries.id = itinerary_days.itinerary_id AND itineraries.user_id = auth.uid()));

-- Create activities table
CREATE TABLE public.activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  itinerary_day_id UUID REFERENCES public.itinerary_days(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  location TEXT,
  start_time TIME,
  end_time TIME,
  duration_minutes INTEGER,
  cost DECIMAL(10,2),
  category TEXT,
  booking_url TEXT,
  notes TEXT,
  order_index INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on activities
ALTER TABLE public.activities ENABLE ROW LEVEL SECURITY;

-- Activities policies
CREATE POLICY "Users can view activities" ON public.activities FOR SELECT 
  USING (EXISTS (
    SELECT 1 FROM public.itinerary_days 
    JOIN public.itineraries ON itineraries.id = itinerary_days.itinerary_id 
    WHERE itinerary_days.id = activities.itinerary_day_id 
    AND (itineraries.user_id = auth.uid() OR itineraries.is_public = true)
  ));
CREATE POLICY "Users can manage own activities" ON public.activities FOR ALL 
  USING (EXISTS (
    SELECT 1 FROM public.itinerary_days 
    JOIN public.itineraries ON itineraries.id = itinerary_days.itinerary_id 
    WHERE itinerary_days.id = activities.itinerary_day_id 
    AND itineraries.user_id = auth.uid()
  ));

-- Create saved_destinations table (user favorites)
CREATE TABLE public.saved_destinations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  destination_id UUID REFERENCES public.destinations(id) ON DELETE CASCADE NOT NULL,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, destination_id)
);

-- Enable RLS on saved_destinations
ALTER TABLE public.saved_destinations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own saved destinations" ON public.saved_destinations FOR ALL USING (auth.uid() = user_id);

-- Create itinerary_likes table
CREATE TABLE public.itinerary_likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  itinerary_id UUID REFERENCES public.itineraries(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, itinerary_id)
);

-- Enable RLS on itinerary_likes
ALTER TABLE public.itinerary_likes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view likes on public itineraries" ON public.itinerary_likes FOR SELECT 
  USING (EXISTS (SELECT 1 FROM public.itineraries WHERE itineraries.id = itinerary_likes.itinerary_id AND itineraries.is_public = true));
CREATE POLICY "Users can manage own likes" ON public.itinerary_likes FOR ALL USING (auth.uid() = user_id);

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create triggers for updated_at
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_destinations_updated_at BEFORE UPDATE ON public.destinations FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_itineraries_updated_at BEFORE UPDATE ON public.itineraries FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Create function to handle new user profile creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (user_id, full_name, avatar_url)
  VALUES (NEW.id, NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'avatar_url');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create trigger to auto-create profile on signup
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Enable realtime for itineraries
ALTER PUBLICATION supabase_realtime ADD TABLE public.itineraries;

-- Insert sample destinations (India-focused)
INSERT INTO public.destinations (name, description, country, region, image_url, rating, highlights, best_time_to_visit, average_budget, tags, is_featured) VALUES
('Jaipur', 'The Pink City - A stunning blend of history, culture, and vibrant architecture', 'India', 'Rajasthan', 'https://images.unsplash.com/photo-1477587458883-47145ed94245?w=800', 4.7, ARRAY['Hawa Mahal', 'Amber Fort', 'City Palace', 'Jantar Mantar'], 'October to March', 15000, ARRAY['heritage', 'culture', 'architecture', 'photography'], true),
('Goa', 'Sun, sand, and soul - India''s beach paradise with Portuguese heritage', 'India', 'Goa', 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=800', 4.5, ARRAY['Beaches', 'Nightlife', 'Water Sports', 'Churches'], 'November to February', 20000, ARRAY['beach', 'nightlife', 'relaxation', 'adventure'], true),
('Kerala', 'God''s Own Country - Backwaters, tea gardens, and Ayurveda retreats', 'India', 'Kerala', 'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=800', 4.8, ARRAY['Backwaters', 'Munnar', 'Ayurveda', 'Wildlife'], 'September to March', 25000, ARRAY['nature', 'wellness', 'backwaters', 'wildlife'], true),
('Varanasi', 'The spiritual heart of India - Ancient rituals on the banks of Ganges', 'India', 'Uttar Pradesh', 'https://images.unsplash.com/photo-1561361513-2d000a50f0dc?w=800', 4.6, ARRAY['Ghats', 'Ganga Aarti', 'Temples', 'Silk Weaving'], 'October to March', 10000, ARRAY['spiritual', 'culture', 'heritage', 'photography'], true),
('Ladakh', 'Land of high passes - Adventure and monasteries in the Himalayas', 'India', 'Ladakh', 'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=800', 4.9, ARRAY['Pangong Lake', 'Monasteries', 'Khardung La', 'Nubra Valley'], 'June to September', 35000, ARRAY['adventure', 'mountains', 'buddhism', 'photography'], true),
('Udaipur', 'City of Lakes - Romance and royalty in Rajasthan', 'India', 'Rajasthan', 'https://images.unsplash.com/photo-1477587458883-47145ed94245?w=800', 4.7, ARRAY['Lake Pichola', 'City Palace', 'Jag Mandir', 'Sunset Views'], 'September to March', 18000, ARRAY['romantic', 'lakes', 'heritage', 'luxury'], true),
('Rishikesh', 'Yoga capital of the world - Adventure sports meet spirituality', 'India', 'Uttarakhand', 'https://images.unsplash.com/photo-1545389336-cf090694435e?w=800', 4.5, ARRAY['River Rafting', 'Yoga Ashrams', 'Beatles Ashram', 'Lakshman Jhula'], 'September to November', 12000, ARRAY['adventure', 'yoga', 'spiritual', 'nature'], false),
('Hampi', 'Ancient ruins of Vijayanagara Empire - UNESCO World Heritage Site', 'India', 'Karnataka', 'https://images.unsplash.com/photo-1590123597325-13bf0d91c0b3?w=800', 4.6, ARRAY['Temple Ruins', 'Boulder Climbing', 'Coracle Ride', 'Sunset Points'], 'October to February', 8000, ARRAY['history', 'ruins', 'photography', 'budget'], false);