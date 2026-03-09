import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Info, Heart, Users, Globe } from "lucide-react";

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <section className="bg-gradient-hero py-16 border-b border-border">
        <div className="container mx-auto px-4 text-center">
          <Badge variant="outline" className="mb-4"><Info className="mr-1 h-3 w-3" />About Us</Badge>
          <h1 className="text-4xl md:text-5xl font-bold mb-4">About <span className="text-gradient-primary">TripSage AI</span></h1>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">We're on a mission to make travel planning effortless with AI-powered personalization.</p>
        </div>
      </section>
      <section className="py-16">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto">
            <Card className="text-center p-6"><Heart className="h-10 w-10 text-primary mx-auto mb-4" /><h3 className="font-semibold mb-2">Passion for Travel</h3><p className="text-muted-foreground text-sm">Built by travelers, for travelers who want authentic experiences.</p></Card>
            <Card className="text-center p-6"><Users className="h-10 w-10 text-secondary mx-auto mb-4" /><h3 className="font-semibold mb-2">Community First</h3><p className="text-muted-foreground text-sm">Share and discover itineraries from fellow travelers.</p></Card>
            <Card className="text-center p-6"><Globe className="h-10 w-10 text-accent mx-auto mb-4" /><h3 className="font-semibold mb-2">India Focused</h3><p className="text-muted-foreground text-sm">Curated destinations celebrating India's rich heritage.</p></Card>
          </div>
        </div>
      </section>
      <Footer />
    </div>
  );
}
