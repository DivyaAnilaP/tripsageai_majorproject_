import { useState } from "react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Download, Loader2, FileText, CheckCircle } from "lucide-react";

interface ExportPDFProps {
  itineraryId: string;
  itineraryTitle: string;
}

export function ExportPDF({ itineraryId, itineraryTitle }: ExportPDFProps) {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleDownload = async () => {
    setIsLoading(true);
    setSuccess(false);

    try {
      const { data, error } = await supabase.functions.invoke("generate-pdf", {
        body: { itineraryId },
      });

      if (error) throw error;

      if (!data?.html) {
        throw new Error("Failed to generate PDF content");
      }

      // Create a Blob from the HTML content
      const blob = new Blob([data.html], { type: "text/html" });
      const url = window.URL.createObjectURL(blob);
      
      // Create a temporary link and trigger download
      const a = document.createElement("a");
      a.href = url;
      a.download = `${itineraryTitle.replace(/[^a-z0-9]/gi, "_")}_itinerary.html`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      setSuccess(true);
      toast({
        title: "Download Started! 📄",
        description: "Your itinerary is being downloaded",
      });

      setTimeout(() => setSuccess(false), 3000);
    } catch (error: any) {
      console.error("Export error:", error);
      toast({
        title: "Export Failed",
        description: error.message || "Failed to export itinerary. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Button 
      variant="outline" 
      className="gap-2" 
      onClick={handleDownload}
      disabled={isLoading}
    >
      {isLoading ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          Generating...
        </>
      ) : success ? (
        <>
          <CheckCircle className="h-4 w-4 text-primary" />
          Downloaded!
        </>
      ) : (
        <>
          <Download className="h-4 w-4" />
          Download PDF
        </>
      )}
    </Button>
  );
}
