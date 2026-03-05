import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export function useSavedDestinations() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: savedIds = [] } = useQuery({
    queryKey: ["saved-destination-ids", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data } = await supabase
        .from("saved_destinations")
        .select("destination_id")
        .eq("user_id", user.id);
      return data?.map((d) => d.destination_id) || [];
    },
    enabled: !!user,
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["saved-destination-ids"] });
  };

  return { savedIds, refresh };
}
