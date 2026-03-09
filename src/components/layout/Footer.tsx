import { Link } from "react-router-dom";
import { Compass, Mail, Phone, Linkedin } from "lucide-react";
import { NewsletterSubscription } from "@/components/newsletter/NewsletterSubscription";

export function Footer() {
  return (
    <footer className="bg-card border-t border-border">
      {/* Newsletter Section */}
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-2xl mx-auto mb-12">
          <NewsletterSubscription />
        </div>

        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 md:grid-cols-4">
          {/* Brand */}
          <div className="col-span-1 sm:col-span-2">
            <Link to="/" className="flex items-center gap-2 mb-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-primary">
                <Compass className="h-5 w-5 text-primary-foreground" />
              </div>
              <span className="text-xl font-bold text-gradient-primary">TripSage AI</span>
            </Link>
            <p className="text-muted-foreground max-w-md mb-6">
              Your AI-powered travel companion. Discover incredible destinations across India 
              with personalized itineraries crafted just for you.
            </p>
            
            {/* Contact Information */}
            <div className="space-y-3">
              <h4 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">Contact Us</h4>
              <div className="flex flex-col gap-2">
                <a
                  href="mailto:pantangidivyaanila@gmail.com"
                  className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors"
                >
                  <Mail className="h-4 w-4" />
                  pantangidivyaanila@gmail.com
                </a>
                <a
                  href="tel:+917032406672"
                  className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors"
                >
                  <Phone className="h-4 w-4" />
                  +91 7032406672
                </a>
                <a
                  href="https://www.linkedin.com/in/divya-anila-pantangi-b1a740253/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors"
                >
                  <Linkedin className="h-4 w-4" />
                  Divya Anila Pantangi
                </a>
              </div>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="font-semibold mb-4">Explore</h3>
            <ul className="space-y-2">
              <li>
                <Link to="/explore" className="text-muted-foreground hover:text-primary transition-colors">
                  Destinations
                </Link>
              </li>
              <li>
                <Link to="/plan" className="text-muted-foreground hover:text-primary transition-colors">
                  Plan a Trip
                </Link>
              </li>
              <li>
                <Link to="/itineraries" className="text-muted-foreground hover:text-primary transition-colors">
                  My Itineraries
                </Link>
              </li>
              <li>
                <Link to="/explainability" className="text-muted-foreground hover:text-primary transition-colors">
                  AI Insights
                </Link>
              </li>
            </ul>
          </div>

          {/* Company */}
          <div>
            <h3 className="font-semibold mb-4">Company</h3>
            <ul className="space-y-2">
              <li>
                <Link to="/about" className="text-muted-foreground hover:text-primary transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <a href="#" className="text-muted-foreground hover:text-primary transition-colors">
                  Privacy Policy
                </a>
              </li>
              <li>
                <a href="#" className="text-muted-foreground hover:text-primary transition-colors">
                  Terms of Service
                </a>
              </li>
              <li>
                <a 
                  href="mailto:pantangidivyaanila@gmail.com" 
                  className="text-muted-foreground hover:text-primary transition-colors"
                >
                  Contact
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-border mt-8 pt-8 text-center text-sm text-muted-foreground">
          <p>© {new Date().getFullYear()} TripSage AI. Made  for travelers by Divya Anila Pantangi.</p>
        </div>
      </div>
    </footer>
  );
}
