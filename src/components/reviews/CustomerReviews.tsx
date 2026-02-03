import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Star, Camera, Send, Heart, MessageCircle, Share2, Image as ImageIcon } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface Review {
  id: string;
  author: string;
  avatar?: string;
  rating: number;
  comment: string;
  photos: string[];
  destination?: string;
  date: string;
  likes: number;
}

// Sample reviews
const sampleReviews: Review[] = [
  {
    id: "1",
    author: "Priya Sharma",
    rating: 5,
    comment: "TripSage made planning our Rajasthan trip so effortless! The AI suggestions for Jaipur were spot-on, and the daily itinerary saved us hours of research. Absolutely loved the food recommendations - tried Dal Baati Churma and it was incredible!",
    photos: ["https://images.unsplash.com/photo-1477587458883-47145ed94245?w=300", "https://images.unsplash.com/photo-1599661046289-e31897846e41?w=300"],
    destination: "Jaipur",
    date: "2 weeks ago",
    likes: 24,
  },
  {
    id: "2",
    author: "Rahul Verma",
    rating: 5,
    comment: "The group tracking feature is a game-changer for family trips! We used it for our Kerala trip with 12 family members, and everyone stayed connected. The safety check-ins gave my parents peace of mind.",
    photos: ["https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=300"],
    destination: "Kerala",
    date: "1 month ago",
    likes: 18,
  },
  {
    id: "3",
    author: "Anita Desai",
    rating: 4,
    comment: "Great app for travel planning! The AI insights are really helpful. Would love to see more budget-friendly accommodation suggestions in future updates.",
    photos: [],
    destination: "Goa",
    date: "3 weeks ago",
    likes: 12,
  },
];

export function CustomerReviews() {
  const [reviews, setReviews] = useState<Review[]>(sampleReviews);
  const [newReview, setNewReview] = useState({ rating: 0, comment: "", photos: [] as string[] });
  const [showForm, setShowForm] = useState(false);
  const [hoverRating, setHoverRating] = useState(0);

  const handleSubmit = () => {
    if (newReview.rating === 0) {
      toast.error("Please select a rating");
      return;
    }
    if (!newReview.comment.trim()) {
      toast.error("Please write a review");
      return;
    }

    const review: Review = {
      id: Date.now().toString(),
      author: "You",
      rating: newReview.rating,
      comment: newReview.comment,
      photos: newReview.photos,
      date: "Just now",
      likes: 0,
    };

    setReviews([review, ...reviews]);
    setNewReview({ rating: 0, comment: "", photos: [] });
    setShowForm(false);
    toast.success("Thank you for your review! 🎉");
  };

  const handlePhotoUpload = () => {
    // Create file input for real photo upload
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.multiple = true;
    
    input.onchange = (e) => {
      const files = (e.target as HTMLInputElement).files;
      if (!files) return;
      
      Array.from(files).forEach(file => {
        const reader = new FileReader();
        reader.onload = (event) => {
          const imageUrl = event.target?.result as string;
          setNewReview(prev => ({
            ...prev,
            photos: [...prev.photos, imageUrl]
          }));
        };
        reader.readAsDataURL(file);
      });
      
      toast.success(`${files.length} photo(s) added!`);
    };
    
    input.click();
  };

  const handleLike = (reviewId: string) => {
    setReviews(reviews.map(r => 
      r.id === reviewId ? { ...r, likes: r.likes + 1 } : r
    ));
  };

  return (
    <section className="py-16 bg-muted/30">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <Badge variant="outline" className="mb-4">
            <MessageCircle className="mr-1 h-3 w-3" />
            Traveler Stories
          </Badge>
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            What Our <span className="text-gradient-primary">Travelers</span> Say
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Real experiences from real travelers. Share your journey and inspire others!
          </p>
        </div>

        {/* Write Review Button */}
        {!showForm && (
          <div className="text-center mb-8">
            <Button 
              onClick={() => setShowForm(true)}
              className="bg-gradient-primary gap-2"
              size="lg"
            >
              <Star className="h-4 w-4" />
              Share Your Experience
            </Button>
          </div>
        )}

        {/* Review Form */}
        {showForm && (
          <Card className="max-w-2xl mx-auto mb-12 border-primary/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Star className="h-5 w-5 text-primary" />
                Write Your Review
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Star Rating */}
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground mr-2">Rating:</span>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    onClick={() => setNewReview({ ...newReview, rating: star })}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    className="p-1 transition-transform hover:scale-110"
                  >
                    <Star
                      className={cn(
                        "h-6 w-6 transition-colors",
                        (hoverRating || newReview.rating) >= star
                          ? "fill-yellow-400 text-yellow-400"
                          : "text-muted-foreground"
                      )}
                    />
                  </button>
                ))}
              </div>

              {/* Review Text */}
              <Textarea
                placeholder="Share your travel experience... What did you love? Any tips for fellow travelers?"
                value={newReview.comment}
                onChange={(e) => setNewReview({ ...newReview, comment: e.target.value })}
                rows={4}
              />

              {/* Photo Upload */}
              <div className="flex items-center gap-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={handlePhotoUpload}
                  className="gap-2"
                >
                  <Camera className="h-4 w-4" />
                  Add Photos
                </Button>
                {newReview.photos.length > 0 && (
                  <span className="text-sm text-muted-foreground">
                    {newReview.photos.length} photo(s) added
                  </span>
                )}
              </div>

              {/* Actions */}
              <div className="flex gap-2 pt-2">
                <Button onClick={handleSubmit} className="bg-gradient-primary gap-2">
                  <Send className="h-4 w-4" />
                  Submit Review
                </Button>
                <Button variant="outline" onClick={() => setShowForm(false)}>
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Reviews Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
          {reviews.map((review) => (
            <Card key={review.id} className="overflow-hidden hover:shadow-lg transition-shadow">
              <CardContent className="p-6">
                {/* Header */}
                <div className="flex items-start gap-3 mb-4">
                  <Avatar className="h-10 w-10 border-2 border-primary/20">
                    <AvatarImage src={review.avatar} />
                    <AvatarFallback className="bg-gradient-primary text-primary-foreground">
                      {review.author.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <h4 className="font-semibold">{review.author}</h4>
                    <div className="flex items-center gap-2">
                      <div className="flex">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={cn(
                              "h-3 w-3",
                              review.rating >= star
                                ? "fill-yellow-400 text-yellow-400"
                                : "text-muted-foreground"
                            )}
                          />
                        ))}
                      </div>
                      <span className="text-xs text-muted-foreground">{review.date}</span>
                    </div>
                  </div>
                </div>

                {/* Destination Badge */}
                {review.destination && (
                  <Badge variant="secondary" className="mb-3 text-xs">
                    📍 {review.destination}
                  </Badge>
                )}

                {/* Comment */}
                <p className="text-sm text-muted-foreground mb-4">{review.comment}</p>

                {/* Photos */}
                {review.photos.length > 0 && (
                  <div className="flex gap-2 mb-4 overflow-x-auto pb-2">
                    {review.photos.map((photo, idx) => (
                      <img
                        key={idx}
                        src={photo}
                        alt={`Trip photo ${idx + 1}`}
                        className="h-20 w-20 object-cover rounded-lg flex-shrink-0"
                      />
                    ))}
                  </div>
                )}

                {/* Actions */}
                <div className="flex items-center gap-4 pt-3 border-t border-border">
                  <button
                    onClick={() => handleLike(review.id)}
                    className="flex items-center gap-1 text-sm text-muted-foreground hover:text-red-500 transition-colors"
                  >
                    <Heart className="h-4 w-4" />
                    {review.likes}
                  </button>
                  <button className="flex items-center gap-1 text-sm text-muted-foreground hover:text-primary transition-colors">
                    <Share2 className="h-4 w-4" />
                    Share
                  </button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
