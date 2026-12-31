import React, { useState } from "react";
import { MapPin, Phone, Clock, Star, MessageSquarePlus, X, CheckCircle2 } from "lucide-react";

export default function Footer() {
  const currentYear = new Date().getFullYear();
  
  // Feedback Modal States
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [roomNumber, setRoomNumber] = useState("");
  const [comment, setComment] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmitFeedback = async (e) => {
    e.preventDefault();
    
    try {
      // Optional: Replace URL with your live API endpoint
      const response = await fetch("http://localhost:5000/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roomNumber, rating, comment }),
      });

      // Show success screen
      setSubmitted(true);
      setTimeout(() => {
        setSubmitted(false);
        setIsFeedbackOpen(false);
        setComment("");
        setRoomNumber("");
        setRating(5);
      }, 2500);
    } catch (err) {
      // Graceful fallback if backend is offline during local test
      setSubmitted(true);
      setTimeout(() => {
        setSubmitted(false);
        setIsFeedbackOpen(false);
      }, 2500);
    }
  };

  return (
    <footer id="contact" className="bg-[#102b20] text-white pt-16 pb-12 px-6 lg:px-10 border-t border-[#1e4635] relative">
      <div className="mx-auto max-w-7xl grid gap-10 md:grid-cols-4">
        
        {/* BRAND & HOTEL INFO */}
        <div className="md:col-span-1">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#c6a36b] font-display text-2xl text-[#dfc28b] bg-[#153d2c]">
              D
            </div>
            <div>
              <h3 className="font-display text-xl font-bold tracking-wide">DEBREDAMO</h3>
              <p className="text-[9px] tracking-[3px] text-[#dfc28b] uppercase">
                112 Rooms & Hospitality
              </p>
            </div>
          </div>
          <p className="mt-5 text-xs text-white/60 leading-6">
            Thank you for choosing Debredamo Hotel. We look forward to serving you with warm Ethiopian hospitality and exceptional in-room dining.
          </p>

          {/* FEEDBACK BUTTON */}
          <button
            onClick={() => setIsFeedbackOpen(true)}
            className="mt-6 inline-flex items-center gap-2 rounded-full border border-[#c6a36b] bg-[#153d2c] px-4 py-2.5 text-xs font-bold tracking-wider text-[#dfc28b] transition hover:bg-[#c6a36b] hover:text-[#153d2c]"
          >
            <MessageSquarePlus size={16} /> LEAVE GUEST REVIEW
          </button>
        </div>

        {/* QUICK NAVIGATION */}
        <div>
          <h4 className="font-display text-lg text-[#dfc28b] mb-4 uppercase tracking-wider text-xs">
            Quick Links
          </h4>
          <ul className="space-y-2.5 text-xs text-white/70">
            <li><a href="#home" className="hover:text-[#dfc28b] transition">Home</a></li>
            <li><a href="#about" className="hover:text-[#dfc28b] transition">About Hotel</a></li>
            <li><a href="#categories" className="hover:text-[#dfc28b] transition">Digital Menu</a></li>
            <li><a href="#services" className="hover:text-[#dfc28b] transition">In-Room Services</a></li>
          </ul>
        </div>

        {/* ROOM SERVICE HOURS */}
        <div>
          <h4 className="font-display text-lg text-[#dfc28b] mb-4 uppercase tracking-wider text-xs">
            Dining & Hours
          </h4>
          <ul className="space-y-2.5 text-xs text-white/70">
            <li className="flex justify-between border-b border-white/10 pb-1.5">
              <span>Breakfast:</span>
              <span className="text-white/90">06:00 AM - 10:30 AM</span>
            </li>
            <li className="flex justify-between border-b border-white/10 pb-1.5">
              <span>All-Day Menu:</span>
              <span className="text-white/90">11:00 AM - 11:00 PM</span>
            </li>
            <li className="flex justify-between pb-1.5">
              <span>In-Room Night Dining:</span>
              <span className="text-[#dfc28b] font-semibold">24 Hours</span>
            </li>
          </ul>
        </div>

        {/* CONTACT & FRONT DESK */}
        <div>
          <h4 className="font-display text-lg text-[#dfc28b] mb-4 uppercase tracking-wider text-xs">
            Front Desk Support
          </h4>
          <div className="space-y-3 text-xs text-white/70">
            <p className="flex items-center gap-2.5">
              <Phone size={15} className="text-[#dfc28b] shrink-0" />
              <span>Dial <strong>'0'</strong> or <strong>'9'</strong> from Room Phone</span>
            </p>
            <p className="flex items-center gap-2.5">
              <MapPin size={15} className="text-[#dfc28b] shrink-0" />
              <span>Debre Damo Hotel, Ethiopia</span>
            </p>
            <p className="flex items-center gap-2.5">
              <Clock size={15} className="text-[#dfc28b] shrink-0" />
              <span>Concierge Desk Open 24/7</span>
            </p>
          </div>
        </div>

      </div>

      {/* COPYRIGHT & CLOSING */}
      <div className="mx-auto max-w-7xl mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row justify-between items-center text-xs text-white/45 gap-4">
        <p>© {currentYear} Debredamo Hotel (112 Rooms). All rights reserved.</p>
        <p className="italic text-[#dfc28b]/70">We look forward to serving you.</p>
      </div>

      {/* FEEDBACK POPUP MODAL */}
      {isFeedbackOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-lg bg-white text-[#26382e] p-6 shadow-2xl relative animate-in zoom-in-95 duration-200">
            <button
              onClick={() => setIsFeedbackOpen(false)}
              className="absolute right-4 top-4 text-[#747b72] hover:text-[#153d2c]"
              aria-label="Close modal"
            >
              <X size={20} />
            </button>

            {submitted ? (
              <div className="py-10 text-center space-y-3">
                <CheckCircle2 className="mx-auto text-emerald-600" size={50} />
                <h4 className="font-display text-2xl font-bold">Thank You!</h4>
                <p className="text-xs text-[#747b72]">
                  Your feedback helps us provide an exceptional experience across our 112 rooms.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmitFeedback} className="space-y-5">
                <div>
                  <h3 className="font-display text-2xl text-[#153d2c]">Guest Feedback</h3>
                  <p className="text-xs text-[#747b72] mt-1">
                    How was your dining and stay experience at Debre Damo Hotel?
                  </p>
                </div>

                {/* STAR RATING INPUT */}
                <div>
                  <label className="block text-xs font-bold tracking-wider text-[#747b72] mb-2 uppercase">
                    Your Rating
                  </label>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(0)}
                        className="p-1 text-[#dfc28b] transition hover:scale-110 focus:outline-none"
                      >
                        <Star
                          size={28}
                          fill={(hoverRating || rating) >= star ? "currentColor" : "none"}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                {/* ROOM NUMBER */}
                <div>
                  <label className="block text-xs font-bold tracking-wider text-[#747b72] mb-1.5 uppercase">
                    Room Number (1 - 112)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., Room 208"
                    value={roomNumber}
                    onChange={(e) => setRoomNumber(e.target.value)}
                    className="w-full border border-[#dcd6cb] px-4 py-2.5 text-sm focus:outline-none focus:border-[#153d2c] rounded-none"
                  />
                </div>

                {/* COMMENT */}
                <div>
                  <label className="block text-xs font-bold tracking-wider text-[#747b72] mb-1.5 uppercase">
                    Comments / Suggestions
                  </label>
                  <textarea
                    rows={3}
                    required
                    placeholder="Tell us what you enjoyed or how we can improve..."
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    className="w-full border border-[#dcd6cb] px-4 py-2.5 text-sm focus:outline-none focus:border-[#153d2c] rounded-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-[#153d2c] py-3 text-xs font-bold tracking-wider text-white transition hover:bg-[#a1834d]"
                >
                  SUBMIT REVIEW
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </footer>
  );
}