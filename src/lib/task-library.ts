/**
 * Unified Task Library — Single source of truth for ALL tasks across personas.
 *
 * Every task gets persona visibility tags so search always queries the full catalog.
 * Pages filter by persona; search sees everything.
 */

export type PersonaTag = "personal" | "professional" | "both";
export type PowerUp = "email" | "sms" | "voice" | "app";
export type TaskBadge = "popular" | "staff-pick" | "new" | "fun";
export type RiskLevel = "low" | "medium" | "high";

export interface UnifiedTask {
  id: string;
  label: string;
  /** Icon name from lucide-react (stored as string for portability) */
  icon: string;
  prompt: string;
  category: string;
  subcategory?: string;
  description?: string;
  capabilities?: string[];
  powerUps?: PowerUp[];
  badge?: TaskBadge;
  popular?: boolean;
  /** Which personas see this task */
  personas: PersonaTag;
  /** Premium gated — requires paid tier */
  premium?: boolean;
  /** Professional-style structured agent steps */
  agentSteps?: {
    estimatedSteps: number;
    riskLevel: RiskLevel;
    steps: Array<{
      action_type: string;
      description: string;
      consent_required: boolean;
      params: Record<string, unknown>;
    }>;
  };
}

// ═══════════════════════════════════════════════════════════════
// PERSONAL-NATIVE TASKS (from ConsumerTaskLibrary)
// ═══════════════════════════════════════════════════════════════

const PERSONAL_TASKS: UnifiedTask[] = [
  // ── Career ──
  { id: "career-intelligence", icon: "Rocket", label: "Career Intelligence", prompt: "/career", category: "Career", popular: true, personas: "both",
    description: "AI-powered career strategy: discovery chat, resume analysis, career intelligence report, skills roadmap, interview prep, 'Why Me' generator, and outreach planning — all in one flow.",
    capabilities: ["Discovery conversation to understand your goals", "Resume analysis with AI-native translation", "30/60/90 day skills roadmap", "Mock interview practice", "Company-specific 'Why Me' pitch documents", "Networking and outreach plans"],
    powerUps: ["email"] },
  { id: "resume-updater", icon: "FileEdit", label: "Resume Updater", prompt: "/career/resume-updater", category: "Career", popular: true, personas: "both", badge: "new",
    description: "Upload your current resume and optionally pull in your LinkedIn profile. AI merges both sources and lets you refine the draft through chat until it's perfect.",
    capabilities: ["Upload or paste your existing resume", "Auto-fetch LinkedIn profile for latest info", "AI merges and updates your resume", "Chat-based refinement loop", "Copy or print the final draft"],
    powerUps: ["email"] },

  // ── Announcements ──
  { id: "baby-announcement", icon: "Baby", label: "Baby Announcement", prompt: "Create a beautiful baby announcement page I can share with family and friends", category: "Announcements", popular: true, personas: "personal",
    description: "This agent creates a gorgeous, shareable baby announcement page. It walks you through the details — name, date, weight, a photo — then builds a page you can text or email to everyone.",
    capabilities: ["Customize colors, fonts, and layout", "Add multiple photos or a gallery", "Include a message from the parents", "Generate a shareable link instantly"],
    powerUps: ["email", "sms"] },
  { id: "engagement-announcement", icon: "Heart", label: "Engagement Announcement", prompt: "Create an engagement announcement page with our story and photos", category: "Announcements", personas: "personal",
    description: "Share the big news with a beautiful page that tells your story.",
    capabilities: ["Tell your 'how we met' story", "Photo gallery support", "Countdown to the wedding", "Guestbook or well-wishes section"],
    powerUps: ["email"] },
  { id: "wedding-announcement", icon: "Church", label: "Wedding Announcement", prompt: "Create a wedding announcement page with date, venue, and RSVP", category: "Announcements", popular: true, personas: "personal",
    description: "A full wedding announcement page with everything your guests need — date, venue, RSVP, registry links.",
    capabilities: ["RSVP tracking with guest counts", "Registry links", "Map and directions", "Photo slideshow"],
    powerUps: ["email", "sms"] },
  { id: "graduation-announcement", icon: "GraduationCap", label: "Graduation Announcement", prompt: "Create a graduation announcement page to celebrate this milestone", category: "Announcements", personas: "personal",
    description: "Celebrate the graduate with a shareable page.",
    capabilities: ["School and degree details", "Photo upload", "Personal message section", "Share via link or social"] },
  { id: "memorial", icon: "Flower2", label: "Memorial / In Memoriam", prompt: "Create a memorial page to honor someone's life and share memories", category: "Announcements", popular: true, personas: "personal",
    description: "A dignified, heartfelt memorial page where family and friends can read about someone's life.",
    capabilities: ["Life story and timeline", "Photo gallery", "Guest memory submissions", "Donation link option"],
    powerUps: ["email"] },
  { id: "retirement-announcement", icon: "Trophy", label: "Retirement Announcement", prompt: "Create a retirement celebration page with career highlights and well-wishes", category: "Announcements", personas: "personal",
    description: "Honor a career well-lived.",
    capabilities: ["Career timeline", "Photo gallery", "Well-wishes section", "Event details if applicable"] },
  { id: "we-moved", icon: "Megaphone", label: "We Moved!", prompt: "Create a 'we moved' announcement with our new address and housewarming details", category: "Announcements", personas: "personal",
    description: "Let everyone know you've moved.",
    capabilities: ["New address with map", "Housewarming event RSVP", "Before & after photos", "Gift registry link"] },
  { id: "new-pet", icon: "Dog", label: "New Pet Announcement", prompt: "Create a fun new pet announcement page with photos", category: "Announcements", personas: "personal",
    description: "Introduce your new furry family member.",
    capabilities: ["Pet photos and fun facts", "Name reveal", "Breed and personality", "Social sharing"] },
  { id: "gender-reveal", icon: "Sparkles", label: "Gender Reveal", prompt: "Create a gender reveal page for friends and family", category: "Announcements", personas: "personal",
    description: "A beautiful gender reveal page with an interactive reveal moment.",
    capabilities: ["Interactive reveal animation", "Photo gallery", "Guest guesses", "Due date countdown"],
    powerUps: ["sms"] },

  // ── Events & RSVPs ──
  { id: "birthday-party", icon: "PartyPopper", label: "Birthday Party", prompt: "Create a birthday party invitation with RSVP tracking", category: "Events & RSVPs", popular: true, personas: "personal",
    description: "A complete birthday party page with built-in RSVP tracking.",
    capabilities: ["RSVP with +1 support", "Food/drink sign-up", "Gift suggestions", "Location map and directions"],
    powerUps: ["email", "sms"] },
  { id: "kids-birthday", icon: "Cake", label: "Kids' Birthday Party", prompt: "Create a fun kids' birthday party page with themes and RSVP", category: "Events & RSVPs", popular: true, personas: "personal",
    description: "A themed party page designed for kids' birthdays.",
    capabilities: ["Fun themed design", "Parent RSVP with kid names", "Snack sign-up", "Allergy notes section"],
    powerUps: ["email", "sms"] },
  { id: "family-reunion", icon: "Users", label: "Family Reunion", prompt: "Create a family reunion page with schedule, location, and who's coming", category: "Events & RSVPs", popular: true, personas: "personal",
    description: "Organize the whole family in one place.",
    capabilities: ["Multi-day schedule", "Potluck sign-up", "Attendee list", "Accommodation suggestions"],
    powerUps: ["email"] },
  { id: "dinner-party", icon: "Utensils", label: "Dinner Party", prompt: "Create a dinner party invitation with menu and RSVP", category: "Events & RSVPs", personas: "personal",
    description: "An elegant dinner party invitation.",
    capabilities: ["Menu preview", "Dietary preference collection", "RSVP tracking", "Dress code and details"] },
  { id: "holiday-party", icon: "PartyPopper", label: "Holiday Party", prompt: "Create a holiday party invitation page with details and RSVP", category: "Events & RSVPs", personas: "personal",
    description: "Festive holiday party page.",
    capabilities: ["Holiday-themed design", "Gift exchange organizer", "Food sign-up", "RSVP with +1"],
    powerUps: ["email"] },
  { id: "concert-event", icon: "Music", label: "Concert / Music Event", prompt: "Create an event page for a concert or music gathering", category: "Events & RSVPs", personas: "personal",
    description: "Promote a local show or house concert.",
    capabilities: ["Artist/performer lineup", "Ticket or entry info", "Venue map", "Set times"] },
  { id: "camping-trip", icon: "Tent", label: "Camping / Outdoor Trip", prompt: "Create a group camping trip page with packing list and sign-up", category: "Events & RSVPs", personas: "personal",
    description: "Coordinate a group outdoor adventure.",
    capabilities: ["Shared packing list", "Gear assignments", "Carpool coordination", "Itinerary and maps"] },
  { id: "watch-party", icon: "Trophy", label: "Watch Party", prompt: "Create a game day watch party page with food sign-ups and RSVP", category: "Events & RSVPs", personas: "personal",
    description: "Game day watch party page.",
    capabilities: ["Food & drink sign-up", "RSVP tracking", "Game time countdown", "Parking and directions"] },
  { id: "religious-celebration", icon: "Church", label: "Religious Celebration", prompt: "Create an event page for a baptism, bar mitzvah, or other celebration", category: "Events & RSVPs", personas: "personal",
    description: "A respectful, beautiful page for religious milestones.",
    capabilities: ["Ceremony and reception details", "RSVP tracking", "Photo gallery", "Gift registry link"] },
  { id: "graduation-party", icon: "GraduationCap", label: "Graduation Party", prompt: "Create a graduation party page with photos and RSVP", category: "Events & RSVPs", personas: "personal",
    description: "Celebrate the grad with a party page.",
    capabilities: ["School photos and highlights", "Party RSVP", "Gift suggestions", "Guest messages"] },

  // ── Teams & Groups ──
  { id: "sports-roster", icon: "Trophy", label: "Sports Team Roster", prompt: "Create a team roster page with player info and contact details", category: "Teams & Groups", popular: true, personas: "personal",
    description: "A clean team roster page.",
    capabilities: ["Player profiles with photos", "Parent contact info", "Jersey number assignments", "Season schedule link"],
    powerUps: ["email", "sms"] },
  { id: "snack-signup", icon: "Utensils", label: "Snack Sign-Up", prompt: "Create a snack/food sign-up sheet for team games or events", category: "Teams & Groups", popular: true, personas: "personal",
    description: "No more group text chaos.",
    capabilities: ["Date-by-date sign-up slots", "Item suggestions", "Allergy awareness", "Automatic reminders"],
    powerUps: ["sms"] },
  { id: "practice-schedule", icon: "CalendarDays", label: "Practice Schedule", prompt: "Create a team practice schedule page parents can check", category: "Teams & Groups", personas: "personal",
    description: "A living schedule page parents can bookmark.",
    capabilities: ["Weekly schedule view", "Location maps", "Rain-out updates", "Coach contact info"],
    powerUps: ["sms"] },
  { id: "carpool-coordinator", icon: "Car", label: "Carpool Coordinator", prompt: "Create a carpool sign-up page for team events or school", category: "Teams & Groups", personas: "personal",
    description: "Coordinate rides.",
    capabilities: ["Driver sign-up by date", "Seat availability", "Pickup/drop-off details", "Contact sharing"] },
  { id: "club-page", icon: "Users", label: "Club or Group Page", prompt: "Create a page for a club, hobby group, or community organization", category: "Teams & Groups", personas: "personal",
    description: "A home base for your club.",
    capabilities: ["Meeting schedule", "Member directory", "Announcements board", "Join request form"],
    powerUps: ["email"] },
  { id: "team-fundraiser", icon: "DollarSign", label: "Team Fundraiser", prompt: "Create a fundraiser page with goal tracker and how to contribute", category: "Teams & Groups", personas: "personal",
    description: "Raise money for the team.",
    capabilities: ["Goal thermometer", "Contribution tracking", "Donor wall", "Payment link integration"],
    powerUps: ["email"] },
  { id: "uniform-order", icon: "Shirt", label: "Uniform / Merch Order", prompt: "Create a team uniform or merch order page with sizes and payment", category: "Teams & Groups", personas: "personal",
    description: "Collect uniform or merch orders.",
    capabilities: ["Size selection per item", "Quantity tracking", "Payment collection", "Order deadline countdown"] },

  // ── Photo & Memories ──
  { id: "photo-album", icon: "Camera", label: "Photo Album", prompt: "Create a shared photo album page for an event or trip", category: "Photo & Memories", popular: true, personas: "personal",
    description: "A shareable photo album page.",
    capabilities: ["Drag-and-drop upload", "Multiple layout options", "Caption support", "Guest photo submissions"] },
  { id: "vacation-photos", icon: "Camera", label: "Vacation Photos", prompt: "Create a vacation photo gallery to share with friends and family", category: "Photo & Memories", personas: "personal",
    description: "Turn vacation photos into a beautiful gallery.",
    capabilities: ["Day-by-day organization", "Photo captions", "Map of locations", "Slideshow mode"] },
  { id: "babys-first-year", icon: "Baby", label: "Baby's First Year", prompt: "Create a milestone photo gallery for baby's first year", category: "Photo & Memories", personas: "personal",
    description: "Document baby's first year.",
    capabilities: ["Monthly milestone photos", "Milestone tracker", "Growth stats", "Family sharing"] },
  { id: "bridal-gallery", icon: "Heart", label: "Bridal Gallery", prompt: "Create a bridal or wedding photo gallery page", category: "Photo & Memories", popular: true, personas: "personal",
    description: "A stunning gallery for wedding photos.",
    capabilities: ["Gallery with multiple albums", "Guest downloads", "Password protection option", "Video support"] },
  { id: "art-portfolio", icon: "Palette", label: "Art Portfolio", prompt: "Create a simple portfolio page to showcase artwork or crafts", category: "Photo & Memories", personas: "both",
    description: "Showcase your creative work.",
    capabilities: ["Grid and detail views", "Project descriptions", "Contact form", "Social links"] },
  { id: "pet-gallery", icon: "Camera", label: "Pet Gallery", prompt: "Create a fun photo gallery page for your pet", category: "Photo & Memories", personas: "personal",
    description: "Because your pet deserves a photo page.",
    capabilities: ["Photo gallery", "Fun captions", "Pet bio section", "Social sharing"] },

  // ── Plan & Organize ──
  { id: "trip-planner-personal", icon: "Plane", label: "Trip Planner", prompt: "Help me plan an upcoming trip with itinerary and packing list", category: "Plan & Organize", popular: true, personas: "personal",
    description: "Your AI travel assistant.",
    capabilities: ["Day-by-day itinerary", "Smart packing list", "Budget tracker", "Booking reminders"],
    powerUps: ["app"] },
  { id: "family-calendar", icon: "CalendarDays", label: "Family Calendar", prompt: "Set up a shared family calendar with birthday tracking", category: "Plan & Organize", popular: true, personas: "personal",
    description: "A shared family calendar.",
    capabilities: ["Birthday tracking", "Event categories", "Shared access", "Reminder notifications"],
    powerUps: ["sms", "app"] },
  { id: "grocery-list", icon: "ShoppingCart", label: "Grocery List", prompt: "Help me create a grocery list for the week", category: "Plan & Organize", personas: "personal",
    description: "Organized grocery list sorted by aisle.",
    capabilities: ["Meal-based generation", "Aisle organization", "Quantity estimates", "Budget tracking"] },
  { id: "meal-planner-personal", icon: "Utensils", label: "Meal Planner", prompt: "Help me plan meals for the week with a shopping list", category: "Plan & Organize", personas: "personal",
    description: "AI meal planning with auto shopping list.",
    capabilities: ["Dietary preference support", "Recipe suggestions", "Auto shopping list", "Leftover optimization"],
    powerUps: ["app"] },
  { id: "home-project", icon: "Home", label: "Home Project Tracker", prompt: "Help me plan and track a home improvement project", category: "Plan & Organize", personas: "personal",
    description: "Planning a renovation or home repair.",
    capabilities: ["Project scope definition", "Material estimates", "Budget tracking", "Progress milestones"],
    powerUps: ["app"] },
  { id: "weekly-planner", icon: "CalendarDays", label: "Weekly Planner", prompt: "Help me plan my week with priorities and time blocks", category: "Plan & Organize", personas: "both",
    description: "Start your week with a plan.",
    capabilities: ["Priority ranking", "Time blocking", "Buffer time", "Review and adjust"] },
  { id: "packing-list", icon: "FileText", label: "Packing List", prompt: "Create a smart packing list for my upcoming trip", category: "Plan & Organize", personas: "personal",
    description: "Complete packing list with nothing forgotten.",
    capabilities: ["Weather-aware suggestions", "Activity-based items", "Toiletry checklist", "Shareable with travel partners"] },
  { id: "holiday-gift-list", icon: "TreePine", label: "Holiday Gift List", prompt: "Help me organize my holiday gift list with budget tracking", category: "Plan & Organize", personas: "personal",
    description: "Organize gifts with budget tracking.",
    capabilities: ["Per-person budgets", "Gift ideas", "Purchase tracking", "Total budget view"] },

  // ── Money & Deals ──
  { id: "budget-tracker", icon: "DollarSign", label: "Budget Tracker", prompt: "Help me set up a simple budget tracker for the month", category: "Money & Deals", popular: true, personas: "personal",
    description: "Simple monthly budget.",
    capabilities: ["Income-based setup", "Category tracking", "Spending alerts", "Monthly comparison"],
    powerUps: ["app"] },
  { id: "find-deal", icon: "ShoppingCart", label: "Find a Better Deal", prompt: "Help me find a better price on something I'm buying", category: "Money & Deals", personas: "personal",
    description: "Price comparison and coupon search.",
    capabilities: ["Price comparison", "Coupon code search", "Alternative suggestions", "Price history"] },
  { id: "bill-reminder", icon: "FileText", label: "Bill Reminder", prompt: "Set up bill reminders so I never miss a payment", category: "Money & Deals", personas: "personal",
    description: "Never miss a payment.",
    capabilities: ["Recurring reminders", "Due date tracking", "Payment confirmation", "Annual overview"],
    powerUps: ["sms", "email"] },
  { id: "subscription-audit-personal", icon: "DollarSign", label: "Subscription Audit", prompt: "Help me audit my subscriptions and find ones to cancel", category: "Money & Deals", personas: "personal",
    description: "Find and cut unused subscriptions.",
    capabilities: ["Subscription inventory", "Usage assessment", "Annual cost calculation", "Cancel recommendations"] },
  { id: "insurance-comparison", icon: "Car", label: "Insurance Comparison", prompt: "Help me compare insurance quotes for the best deal", category: "Money & Deals", personas: "personal",
    description: "Compare coverage side-by-side.",
    capabilities: ["Side-by-side comparison", "Coverage analysis", "Deductible calculator", "Recommendation summary"],
    powerUps: ["app"] },
  { id: "savings-goal", icon: "DollarSign", label: "Savings Goal", prompt: "Help me set up and track a savings goal", category: "Money & Deals", personas: "personal",
    description: "Track savings toward a goal.",
    capabilities: ["Goal calculator", "Weekly/monthly targets", "Progress tracking", "Milestone celebrations"],
    powerUps: ["app"] },

  // ── Health & Wellness ──
  { id: "doctor-visit-prep", icon: "Stethoscope", label: "Doctor Visit Prep", prompt: "Help me prepare questions for my doctor appointment", category: "Health & Wellness", popular: true, personas: "personal",
    description: "Prepare for your doctor's appointment.",
    capabilities: ["Question organizer", "Symptom timeline", "Medication list", "Follow-up tracker"],
    powerUps: ["app"] },
  { id: "fitness-plan", icon: "Dumbbell", label: "Fitness Plan", prompt: "Help me create a simple weekly fitness routine", category: "Health & Wellness", personas: "personal",
    description: "A realistic weekly routine.",
    capabilities: ["Personalized to fitness level", "Progressive difficulty", "Rest day scheduling", "Exercise descriptions"],
    powerUps: ["sms"] },
  { id: "healthy-eating", icon: "Utensils", label: "Healthy Eating Plan", prompt: "Help me plan healthier meals this week", category: "Health & Wellness", personas: "personal",
    description: "Healthy meal ideas for the week.",
    capabilities: ["Dietary preference support", "Calorie-aware options", "Shopping list", "Prep time estimates"] },
  { id: "medication-tracker", icon: "FileText", label: "Medication Tracker", prompt: "Help me set up medication reminders and tracking", category: "Health & Wellness", personas: "personal",
    description: "Track medications and reminders.",
    capabilities: ["Medication schedule", "Dosage tracking", "Refill reminders", "Side effect notes"],
    powerUps: ["sms", "voice", "app"] },
  { id: "symptom-journal", icon: "Stethoscope", label: "Symptom Journal", prompt: "Help me track symptoms to discuss with my doctor", category: "Health & Wellness", personas: "personal",
    description: "Log symptoms over time.",
    capabilities: ["Daily symptom logging", "Severity tracking", "Trigger identification", "Printable summary"],
    powerUps: ["app"] },

  // ── Stay in Touch ──
  { id: "remember-birthdays", icon: "Heart", label: "Remember Birthdays", prompt: "Help me track important dates for friends and family", category: "Stay in Touch", popular: true, personas: "personal",
    description: "Never forget a birthday or important date.",
    capabilities: ["Date tracking", "Advance reminders", "Gift suggestions", "Relationship notes"],
    powerUps: ["sms", "email"] },
  { id: "draft-message", icon: "MessageCircle", label: "Draft a Thoughtful Message", prompt: "Help me write a message to someone I care about", category: "Stay in Touch", personas: "personal",
    description: "Draft something genuine.",
    capabilities: ["Tone matching", "Context-aware drafts", "Multiple versions", "Send reminders"],
    powerUps: ["email"] },
  { id: "find-gift", icon: "Gift", label: "Find the Perfect Gift", prompt: "Help me find a gift for someone special", category: "Stay in Touch", personas: "personal",
    description: "Personalized gift ideas within your budget.",
    capabilities: ["Personality-based suggestions", "Budget filtering", "Occasion matching", "Purchase links"] },
  { id: "catchup-call", icon: "Phone", label: "Catch Up Call Reminder", prompt: "Glass, remind me to call people I haven't talked to in a while", category: "Stay in Touch", personas: "personal",
    description: "Track who you haven't connected with.",
    capabilities: ["Contact frequency tracking", "Gentle reminders", "Talking point suggestions", "Call log notes"],
    powerUps: ["sms", "voice"] },
  { id: "thank-you-notes", icon: "Mail", label: "Thank You Notes", prompt: "Help me write thank you notes for recent gifts or kindnesses", category: "Stay in Touch", personas: "personal",
    description: "Genuine thank-you notes, not cookie-cutter.",
    capabilities: ["Personalized drafts", "Tracking list", "Multiple formats", "Batch mode"],
    powerUps: ["email"] },
  { id: "anniversary-planner", icon: "Heart", label: "Anniversary Planner", prompt: "Help me plan something special for an anniversary", category: "Stay in Touch", personas: "personal",
    description: "Plan something memorable.",
    capabilities: ["Budget-aware ideas", "Reservation help", "Gift suggestions", "Timeline planning"] },

  // ── Learn & Research ──
  { id: "research-topic", icon: "BookOpen", label: "Research a Topic", prompt: "Help me research a topic I'm curious about", category: "Learn & Research", popular: true, personas: "both",
    description: "Deep research with sources.",
    capabilities: ["Web research", "Source citations", "Summary report", "Follow-up questions"] },
  { id: "school-finder", icon: "BookOpen", label: "School Finder", prompt: "Help me research and compare schools in my area", category: "Learn & Research", personas: "personal",
    description: "Compare schools.",
    capabilities: ["Side-by-side comparison", "Rating aggregation", "Distance calculation", "Program details"],
    powerUps: ["app"] },
  { id: "product-comparison", icon: "ShoppingCart", label: "Product Comparison", prompt: "Help me compare products before I buy", category: "Learn & Research", personas: "personal",
    description: "Compare before you buy.",
    capabilities: ["Feature comparison", "Price tracking", "Review synthesis", "Winner recommendation"],
    powerUps: ["app"] },
  { id: "neighborhood-research", icon: "Home", label: "Neighborhood Research", prompt: "Help me research a neighborhood I'm thinking about moving to", category: "Learn & Research", personas: "personal",
    description: "Full neighborhood picture.",
    capabilities: ["Safety data", "School ratings", "Commute analysis", "Amenity mapping"] },
  { id: "book-recs", icon: "BookOpen", label: "Book Recommendations", prompt: "Help me find books I'd enjoy based on what I've liked", category: "Learn & Research", personas: "personal",
    description: "Find your next great read.",
    capabilities: ["Taste matching", "Genre exploration", "Reading list builder", "Review summaries"] },
  { id: "car-research", icon: "Car", label: "Car Research", prompt: "Help me research and compare cars I'm considering", category: "Learn & Research", personas: "personal",
    description: "Compare cars on every metric.",
    capabilities: ["Model comparison", "Reliability data", "Cost of ownership", "Best deals nearby"],
    powerUps: ["app"] },

  // ── Create & Share ──
  { id: "link-page", icon: "Share2", label: "Share a Link Page", prompt: "Create a simple shareable page with links and info", category: "Create & Share", popular: true, personas: "personal",
    description: "Your own Linktree in 60 seconds.",
    capabilities: ["Custom link list", "Bio section", "Social links", "Custom design"],
    powerUps: ["app"] },
  { id: "personal-landing", icon: "Globe", label: "Personal Landing Page", prompt: "Create a simple personal landing page with my bio and links", category: "Create & Share", personas: "personal",
    description: "Your personal corner of the internet.",
    capabilities: ["Bio and photo", "Social links", "Portfolio section", "Contact form"],
    powerUps: ["email", "app"] },
  { id: "resume-page", icon: "FileText", label: "Resume / CV Page", prompt: "Create a simple online resume page I can share", category: "Create & Share", personas: "both",
    description: "Shareable web resume.",
    capabilities: ["Professional layout", "Experience timeline", "Skills section", "Download as PDF option"],
    powerUps: ["app"] },
  { id: "side-project-page", icon: "Rocket", label: "Side Project Page", prompt: "Create a page to showcase a side project or idea", category: "Create & Share", personas: "both",
    description: "Give your side project a proper page.",
    capabilities: ["Project description", "Screenshot gallery", "Tech stack / details", "Call to action"],
    powerUps: ["app"] },
  { id: "portfolio-page", icon: "Palette", label: "Portfolio Page", prompt: "Create a simple portfolio to showcase my work", category: "Create & Share", personas: "both",
    description: "Make your work shine.",
    capabilities: ["Project showcase", "Categorization", "Client testimonials", "Contact info"],
    powerUps: ["email", "app"] },

  // ── Life Admin ──
  { id: "handle-bill", icon: "Home", label: "Handle a Bill", prompt: "Help me manage a bill or subscription renewal", category: "Life Admin", personas: "personal",
    description: "Deal with that bill.",
    capabilities: ["Bill breakdown", "Alternative suggestions", "Payment scheduling", "Dispute drafting"],
    powerUps: ["email", "voice"] },
  { id: "book-service", icon: "Car", label: "Book a Service", prompt: "Help me schedule a car service or repair appointment", category: "Life Admin", personas: "personal",
    description: "Find and book services.",
    capabilities: ["Provider search", "Price comparison", "Appointment scheduling", "Reminder setup"],
    powerUps: ["voice", "sms"] },
  { id: "organize-docs", icon: "FileText", label: "Organize Documents", prompt: "Help me organize important documents and know where everything is", category: "Life Admin", personas: "personal",
    description: "Finally get organized.",
    capabilities: ["Document checklist", "Category system", "Location tracking", "Digital backup plan"],
    powerUps: ["app"] },
  { id: "personal-goal", icon: "Star", label: "Set a Personal Goal", prompt: "Help me define and track a personal goal", category: "Life Admin", personas: "personal",
    description: "Turn intention into action.",
    capabilities: ["SMART goal framework", "Milestone planning", "Progress tracking", "Accountability check-ins"],
    powerUps: ["sms"] },
  { id: "catch-up-messages", icon: "Mail", label: "Catch Up on Messages", prompt: "Help me draft replies to people waiting on me", category: "Life Admin", personas: "personal",
    description: "Clear the message backlog.",
    capabilities: ["Priority sorting", "Draft suggestions", "Tone matching", "Batch processing"],
    powerUps: ["email"] },

  // ── Instant Apps ──
  { id: "expense-splitter", icon: "Calculator", label: "Trip Expense Splitter", prompt: "Build me a calculator that splits trip expenses fairly among friends", category: "Instant Apps", popular: true, personas: "personal",
    description: "Fair expense splitting.",
    capabilities: ["Multi-person tracking", "Uneven split support", "Settlement summary", "Shareable results link"],
    powerUps: ["app", "sms"] },
  { id: "chore-chart", icon: "FileText", label: "Chore Chart", prompt: "Create a family chore chart that tracks who does what this week", category: "Instant Apps", personas: "personal",
    description: "Family chore tracking.",
    capabilities: ["Assignable tasks", "Completion tracking", "Weekly rotation", "Point system option"],
    powerUps: ["app", "sms"] },
  { id: "pet-sitter-sheet", icon: "Dog", label: "Pet Sitter Info Sheet", prompt: "Create a pet sitter info sheet with everything they need to know", category: "Instant Apps", personas: "personal",
    description: "Complete pet-sitter info.",
    capabilities: ["Feeding schedule", "Medication details", "Vet contact info", "House rules and quirks"],
    powerUps: ["app"] },
  { id: "compare-spreadsheets", icon: "FileText", label: "Compare Two Spreadsheets", prompt: "Help me compare two spreadsheets and find differences", category: "Instant Apps", personas: "both",
    description: "Spreadsheet diff tool.",
    capabilities: ["Side-by-side diff", "Change highlighting", "Export results", "Column matching"],
    powerUps: ["app"] },
  { id: "tip-calculator", icon: "DollarSign", label: "Tip Calculator", prompt: "Build me a tip calculator with split options", category: "Instant Apps", personas: "personal",
    description: "Quick tip calculator.",
    capabilities: ["Custom tip %", "Per-person split", "Tax handling", "Round-up option"],
    powerUps: ["app"] },
  { id: "countdown-timer", icon: "CalendarDays", label: "Countdown Timer", prompt: "Create a countdown page for an important date", category: "Instant Apps", personas: "personal",
    description: "Shareable countdown page.",
    capabilities: ["Custom design", "Shareable link", "Multiple time units", "Background image"],
    powerUps: ["app"] },

  // ── Legal Docs ──
  { id: "draft-will", icon: "Shield", label: "Draft a Will", prompt: "Help me create a basic will draft I can review with a lawyer", category: "Legal Docs", popular: true, personas: "personal",
    description: "Infinitely better than no will at all.",
    capabilities: ["Guided Q&A for key decisions", "Beneficiary assignments", "Executor designation", "Guardianship for minors"],
    powerUps: ["app"] },
  { id: "power-of-attorney", icon: "Shield", label: "Power of Attorney", prompt: "Help me draft a power of attorney document", category: "Legal Docs", personas: "personal",
    description: "Designate decision-making authority.",
    capabilities: ["Financial vs medical POA", "Agent designation", "Scope limitations", "Revocation clause"],
    powerUps: ["app"] },
  { id: "living-will", icon: "Shield", label: "Living Will / Advance Directive", prompt: "Help me create a living will or advance healthcare directive", category: "Legal Docs", personas: "personal",
    description: "Document your healthcare wishes.",
    capabilities: ["Treatment preferences", "DNR decisions", "Organ donation wishes", "Healthcare proxy designation"],
    powerUps: ["app"] },
  { id: "llc-agreement", icon: "FileText", label: "LLC Operating Agreement", prompt: "Help me draft a basic LLC operating agreement", category: "Legal Docs", personas: "both",
    description: "Structured operating agreement.",
    capabilities: ["Member roles and ownership %", "Profit distribution", "Voting rights", "Dissolution terms"],
    powerUps: ["app"] },
  { id: "nda", icon: "FileText", label: "NDA / Confidentiality Agreement", prompt: "Help me draft a non-disclosure agreement", category: "Legal Docs", personas: "both",
    description: "NDA before sharing your idea.",
    capabilities: ["Mutual or one-way", "Definition of confidential info", "Term and duration", "Breach remedies"],
    powerUps: ["app", "email"] },
  { id: "freelance-contract", icon: "FileText", label: "Freelance Contract", prompt: "Help me draft a freelance or independent contractor agreement", category: "Legal Docs", personas: "both",
    description: "Protect yourself and your clients.",
    capabilities: ["Scope of work", "Payment terms", "IP ownership", "Termination clause"],
    powerUps: ["app", "email"] },
  { id: "patent-assistant", icon: "FileText", label: "Patent Assistant", prompt: "Help me prepare a complete patent application package for my invention", category: "Legal Docs", popular: true, personas: "both", premium: true,
    description: "Full patent preparation workflow — normally costs $15K–$30K in attorney hours.",
    capabilities: ["Structured invention interview", "Automated prior art search", "Specification with claims", "Per-claim risk assessment", "Attorney engagement brief", "Filing strategy recommendation"],
    powerUps: ["app"] },
  { id: "patent-review", icon: "FileText", label: "Patent Draft Review", prompt: "I have an existing patent draft — review it and suggest improvements", category: "Legal Docs", personas: "both", premium: true,
    description: "Review existing patent drafts for weakness.",
    capabilities: ["Claim-by-claim strength assessment", "Prior art gap analysis", "Language recommendations", "Missing claims identification"],
    powerUps: ["app"] },
  { id: "lease-agreement", icon: "FileText", label: "Lease Agreement", prompt: "Help me draft a residential lease agreement", category: "Legal Docs", personas: "personal",
    description: "Structured lease agreement.",
    capabilities: ["Rent and deposit terms", "Maintenance responsibilities", "Pet and guest policies", "Early termination clause"],
    powerUps: ["app"] },

  // ── Digital ──
  { id: "website-audit", icon: "FileText", label: "Website Audit Agent", prompt: "Crawl my website and produce a comprehensive QA audit", category: "Digital", popular: true, personas: "both", premium: true,
    description: "Human QA tester + automated crawler in one. Finds what Lighthouse misses.",
    capabilities: ["Full site crawl with dead link detection", "UX flow analysis", "Accessibility compliance check", "SEO audit", "Performance flags", "Content completeness check", "Mobile responsiveness verification", "Prioritized fix list"],
    powerUps: ["app", "email"] },
  { id: "website-audit-review", icon: "FileText", label: "Website Audit Review", prompt: "Review an existing website audit report and create implementation plan", category: "Digital", personas: "both",
    description: "Validate and prioritize existing audit findings.",
    capabilities: ["Finding validation", "Business impact prioritization", "Developer-ready fix specs", "Effort estimation", "Implementation roadmap"],
    powerUps: ["app"] },

  // ── Human Hygiene ──
  { id: "cancel-subscriptions", icon: "Crown", label: "Cancel My Subscriptions", prompt: "Help me find and cancel subscriptions I'm not using", category: "Human Hygiene", popular: true, personas: "personal",
    description: "Cancel unused subscriptions.",
    capabilities: ["Subscription discovery", "Annual cost calculation", "Cancel instructions per service", "Agent can cancel for you"],
    powerUps: ["voice", "email"] },
  { id: "cancel-credit-card", icon: "Shield", label: "Cancel a Credit Card", prompt: "Help me cancel a credit card and handle the process", category: "Human Hygiene", personas: "personal",
    description: "Full card cancellation process.",
    capabilities: ["Autopay migration checklist", "Points/rewards check", "Call script for issuer", "Confirmation tracking"],
    powerUps: ["voice"] },
  { id: "organize-passwords", icon: "FileText", label: "Organize My Passwords", prompt: "Help me audit and organize my passwords and accounts", category: "Human Hygiene", popular: true, personas: "personal",
    description: "Audit and secure your digital life.",
    capabilities: ["Account inventory", "Weak password identification", "Password manager setup guide", "2FA recommendations"],
    powerUps: ["app"] },
  { id: "unsubscribe-junk", icon: "Mail", label: "Unsubscribe from Junk Email", prompt: "Help me mass unsubscribe from newsletters and junk email", category: "Human Hygiene", personas: "personal",
    description: "Take back your inbox.",
    capabilities: ["Email audit", "Bulk unsubscribe", "Keep vs delete decisions", "Inbox zero plan"],
    powerUps: ["email"] },
  { id: "negotiate-bill", icon: "Phone", label: "Negotiate a Bill", prompt: "Help me negotiate a lower rate on a bill", category: "Human Hygiene", popular: true, personas: "personal",
    description: "Most people save 20-30%.",
    capabilities: ["Competitor rate research", "Call script generation", "Objection responses", "Follow-up if needed"],
    powerUps: ["voice"] },
  { id: "declutter-room", icon: "Home", label: "Declutter a Room", prompt: "Help me systematically declutter and organize a room", category: "Human Hygiene", personas: "personal",
    description: "Step-by-step declutter plan.",
    capabilities: ["Room-by-room plan", "Keep/donate/trash framework", "Before/after tracking", "Donation drop-off locations"],
    powerUps: ["app"] },
  { id: "renew-registration", icon: "Car", label: "Renew My Registration", prompt: "Help me renew my car registration and handle the paperwork", category: "Human Hygiene", personas: "personal",
    description: "State-specific renewal process.",
    capabilities: ["State-specific instructions", "Document checklist", "Online vs in-person options", "Deadline reminders"],
    powerUps: ["sms"] },
  { id: "find-doctor", icon: "Stethoscope", label: "Find a Doctor", prompt: "Help me find a new doctor that accepts my insurance", category: "Human Hygiene", personas: "personal",
    description: "In-network doctor search.",
    capabilities: ["Insurance network check", "Rating comparison", "Speciality matching", "Appointment booking help"],
    powerUps: ["voice"] },
  { id: "check-credit", icon: "DollarSign", label: "Check My Credit Report", prompt: "Help me check my credit report and understand what's on it", category: "Human Hygiene", personas: "personal",
    description: "Understand your credit report.",
    capabilities: ["Free report access guide", "Error identification", "Dispute letter drafts", "Score improvement tips"],
    powerUps: ["app"] },

  // ── Business Hygiene ──
  { id: "saas-audit", icon: "Settings2", label: "Audit My SaaS Stack", prompt: "Help me audit our business SaaS subscriptions and find waste", category: "Business Hygiene", popular: true, personas: "professional",
    description: "Find unused SaaS tools.",
    capabilities: ["SaaS inventory", "Usage assessment", "Overlap detection", "Annual savings calculation"],
    powerUps: ["app", "email"] },
  { id: "update-licenses", icon: "FileText", label: "Update Business Licenses", prompt: "Help me check which business licenses need renewal", category: "Business Hygiene", personas: "professional",
    description: "Don't let licenses lapse.",
    capabilities: ["License inventory", "Expiration tracking", "Renewal instructions", "Deadline reminders"],
    powerUps: ["sms", "email"] },
  { id: "privacy-policy", icon: "Shield", label: "Privacy Policy Generator", prompt: "Help me create or update our website privacy policy", category: "Business Hygiene", personas: "professional",
    description: "GDPR/CCPA-aware privacy policy.",
    capabilities: ["Data practice questionnaire", "GDPR compliance", "CCPA compliance", "Cookie policy"],
    powerUps: ["app"] },
  { id: "terms-of-service", icon: "FileText", label: "Terms of Service Draft", prompt: "Help me draft terms of service for our website or app", category: "Business Hygiene", personas: "professional",
    description: "Tailored ToS.",
    capabilities: ["User conduct rules", "Liability limitations", "IP ownership", "Termination and refund terms"],
    powerUps: ["app"] },
  { id: "vendor-contract-review", icon: "DollarSign", label: "Vendor Contract Review", prompt: "Help me review a vendor contract and flag potential issues", category: "Business Hygiene", personas: "professional",
    description: "Flag risky contract clauses.",
    capabilities: ["Key term extraction", "Risk flagging", "Negotiation suggestions", "Comparison to market standard"],
    powerUps: ["app"] },
  { id: "employee-handbook", icon: "Users", label: "Employee Handbook Starter", prompt: "Help me create a basic employee handbook", category: "Business Hygiene", personas: "professional",
    description: "Structured handbook starter.",
    capabilities: ["PTO and leave policies", "Code of conduct", "Benefits overview", "Compliance sections"],
    powerUps: ["app"] },
  { id: "clean-business-email", icon: "Mail", label: "Clean Up Business Email", prompt: "Help me organize and clean up our business email accounts", category: "Business Hygiene", personas: "professional",
    description: "Audit and secure business email.",
    capabilities: ["Account audit", "Distribution list cleanup", "Forwarding rules", "Security recommendations"],
    powerUps: ["email"] },
  { id: "tax-prep-checklist", icon: "DollarSign", label: "Tax Prep Checklist", prompt: "Help me organize documents for business tax preparation", category: "Business Hygiene", popular: true, personas: "professional",
    description: "Never scramble at tax time.",
    capabilities: ["Document checklist by entity type", "Deduction reminders", "Quarterly deadline tracking", "CPA prep package"],
    powerUps: ["app"] },

  // ── Social Media ──
  { id: "social-augmentation-personal", icon: "Sparkles", label: "Social Media Augmentation", prompt: "/task-workspace?task=social-augmentation", category: "Social Media", popular: true, personas: "both",
    description: "AI-powered reply suggestions on any platform.",
    capabilities: ["Load your voice profile and goals", "AI-improved replies on any platform", "Right-click augmentation via overlay", "Platform-aware tone adaptation"],
    powerUps: ["app"] },
  { id: "draft-social-posts", icon: "MessageCircle", label: "Draft Social Posts", prompt: "Help me draft a week of social media posts", category: "Social Media", personas: "both",
    description: "Full week of platform-specific posts.",
    capabilities: ["Platform-specific formatting", "Hashtag suggestions", "Posting schedule", "Engagement hooks"],
    powerUps: ["app"] },
  { id: "social-bio-refresh", icon: "Globe", label: "Social Media Bio Refresh", prompt: "Help me rewrite my social media bios across all platforms", category: "Social Media", personas: "both",
    description: "Platform-optimized bios.",
    capabilities: ["Platform-specific bios", "Character limit optimization", "Keyword optimization", "Consistent branding"] },
  { id: "social-audit", icon: "Search", label: "Social Media Audit", prompt: "Audit my social media presence and give me actionable improvements", category: "Social Media", personas: "both",
    description: "Prioritized improvements for growth.",
    capabilities: ["Profile completeness check", "Content mix analysis", "Engagement pattern review", "Competitor benchmarking"],
    powerUps: ["app"] },

  // ── Marketing Strategy ──
  { id: "brand-strategy-generator", icon: "Target", label: "Brand Strategy Generator", prompt: "Analyze my website and generate a complete brand positioning strategy with audience segments, content pillars, and viral hooks", category: "Marketing", popular: true, personas: "professional", badge: "new", premium: true,
    description: "Crawl your website and produce a full brand strategy: unique positioning, audience personas, 5 content pillars with post ideas, viral hook templates, and voice/tone guidelines.",
    capabilities: ["Website crawl and competitive analysis", "Audience segment identification with pain points", "Brand positioning and core message development", "5 content pillars with post ideas per platform", "Curiosity, controversy, and storytelling viral hooks", "Voice and tone guidelines document"],
    powerUps: ["app", "email"],
    agentSteps: { estimatedSteps: 7, riskLevel: "low", steps: [
      { action_type: "web_navigate", description: "Crawl target website and key pages", consent_required: true, params: {} },
      { action_type: "web_screenshot", description: "Capture homepage, pricing, and features", consent_required: false, params: {} },
      { action_type: "web_navigate", description: "Research competitors and market positioning", consent_required: true, params: {} },
      { action_type: "api_call", description: "Analyze audience segments and pain points", consent_required: false, params: {} },
      { action_type: "api_call", description: "Generate brand positioning and content pillars", consent_required: false, params: {} },
      { action_type: "api_call", description: "Create viral hooks and voice guidelines", consent_required: false, params: {} },
      { action_type: "file_operation", description: "Compile brand strategy document", consent_required: true, params: {} },
    ] } },
  { id: "content-calendar", icon: "CalendarDays", label: "Content Calendar Builder", prompt: "Generate a 30-day content calendar based on my brand strategy and content pillars", category: "Marketing", personas: "professional", badge: "new",
    description: "Turn your brand pillars into a month of scheduled posts across platforms.",
    capabilities: ["Platform-specific post drafts", "Posting schedule with optimal times", "Hashtag and hook suggestions", "Content mix balancing across pillars"],
    powerUps: ["app"] },


  { id: "visual-feedback", icon: "Camera", label: "Visual Feedback & Annotation", prompt: "/task-workspace?task=feedback-capture", category: "Productivity", popular: true, personas: "both",
    description: "Capture screenshots with inline notes for feedback on any project.",
    capabilities: ["Screenshot capture with notes", "Drag-and-drop panel", "Session-based grouping", "Save and share reports"],
    powerUps: ["app"] },
];

// ═══════════════════════════════════════════════════════════════
// PROFESSIONAL-NATIVE TASKS (from TaskTemplatesPage)
// ═══════════════════════════════════════════════════════════════

const PROFESSIONAL_TASKS: UnifiedTask[] = [
  // ── Sales ──
  { id: "linkedin-outreach", icon: "Linkedin", label: "LinkedIn Outreach Campaign", prompt: "Send personalized connection requests and follow-up messages to prospects.", category: "Sales", personas: "professional", badge: "popular",
    description: "Send personalized connection requests and follow-up messages to prospects in your industry.",
    capabilities: ["Personalized connection requests", "Follow-up message sequences", "Prospect search and filtering", "CRM activity logging", "Email intro templates"],
    agentSteps: { estimatedSteps: 6, riskLevel: "high", steps: [
      { action_type: "web_navigate", description: "Open LinkedIn and navigate to search", consent_required: true, params: {} },
      { action_type: "web_type", description: "Search for target prospects", consent_required: true, params: {} },
      { action_type: "web_screenshot", description: "Capture search results for review", consent_required: false, params: {} },
      { action_type: "web_click", description: "Open first prospect profile", consent_required: true, params: {} },
      { action_type: "web_click", description: "Send personalized connection request", consent_required: true, params: {} },
      { action_type: "send_email", description: "Send follow-up email with intro template", consent_required: true, params: {} },
    ] } },
  { id: "cold-call", icon: "Phone", label: "Sales Cold Call Campaign", prompt: "Initiate voice calls to leads with a scripted intro.", category: "Sales", personas: "professional",
    description: "Initiate voice calls to leads with a scripted intro and log outcomes automatically.",
    capabilities: ["Lead list loading", "Scripted call intros", "Outcome logging", "Follow-up email automation"],
    agentSteps: { estimatedSteps: 4, riskLevel: "high", steps: [
      { action_type: "api_call", description: "Load lead list and call script", consent_required: true, params: {} },
      { action_type: "api_call", description: "Initiate voice call to first lead", consent_required: true, params: {} },
      { action_type: "web_screenshot", description: "Log call outcome and notes", consent_required: false, params: {} },
      { action_type: "send_email", description: "Send follow-up email to contacted leads", consent_required: true, params: {} },
    ] } },
  { id: "competitor-spy", icon: "TrendingUp", label: "Competitor Intelligence Report", prompt: "Monitor competitor websites and get a weekly summary.", category: "Sales", personas: "professional", badge: "staff-pick", premium: true,
    description: "Monitor competitor websites, pricing pages, and social accounts — get a weekly summary of changes.",
    capabilities: ["Website change detection", "Pricing page monitoring", "Social media tracking", "Comparison report generation", "Weekly digest delivery"],
    agentSteps: { estimatedSteps: 5, riskLevel: "low", steps: [
      { action_type: "web_navigate", description: "Visit competitor website", consent_required: true, params: {} },
      { action_type: "web_screenshot", description: "Capture pricing page", consent_required: false, params: {} },
      { action_type: "web_navigate", description: "Check competitor social media", consent_required: true, params: {} },
      { action_type: "web_screenshot", description: "Capture recent posts", consent_required: false, params: {} },
      { action_type: "file_operation", description: "Generate comparison report", consent_required: true, params: {} },
    ] } },

  // ── Email ──
  { id: "email-followup", icon: "Mail", label: "3-Email Follow-up Sequence", prompt: "Draft and send a 3-email nurture sequence.", category: "Email", personas: "professional", badge: "popular",
    description: "Draft and send a 3-email nurture sequence to your unanswered contacts from this week.",
    capabilities: ["Inbox scanning for unanswered threads", "AI-drafted follow-up copy", "Timed send scheduling", "Contact prioritization", "Response tracking"],
    agentSteps: { estimatedSteps: 5, riskLevel: "high", steps: [
      { action_type: "api_call", description: "Scan inbox for unanswered emails", consent_required: true, params: {} },
      { action_type: "web_screenshot", description: "Review contacts needing follow-up", consent_required: false, params: {} },
      { action_type: "send_email", description: "Send follow-up #1", consent_required: true, params: {} },
      { action_type: "wait", description: "Wait 2 days", consent_required: false, params: {} },
      { action_type: "send_email", description: "Send follow-up #2", consent_required: true, params: {} },
    ] } },
  { id: "inbox-zero", icon: "Mail", label: "Inbox Zero Blitz", prompt: "Triage your inbox: archive, flag, draft replies.", category: "Email", personas: "both", badge: "new",
    description: "Triage your inbox: archive newsletters, flag urgent items, draft quick replies.",
    capabilities: ["Email categorization", "Newsletter auto-archive", "Priority flagging", "Quick reply drafting"],
    agentSteps: { estimatedSteps: 4, riskLevel: "medium", steps: [
      { action_type: "api_call", description: "Fetch and categorize unread emails", consent_required: true, params: {} },
      { action_type: "api_call", description: "Archive newsletters and promotional emails", consent_required: true, params: {} },
      { action_type: "api_call", description: "Flag urgent emails", consent_required: true, params: {} },
      { action_type: "send_email", description: "Draft quick replies", consent_required: true, params: {} },
    ] } },

  // ── Productivity ──
  { id: "calendar-cleanup", icon: "Calendar", label: "Weekly Calendar Optimization", prompt: "Review upcoming events and block focus time.", category: "Productivity", personas: "both",
    description: "Review upcoming events, suggest cancellations, and block focus time.",
    capabilities: ["Calendar event analysis", "Meeting consolidation suggestions", "Focus time blocking", "Cancellation recommendations"],
    agentSteps: { estimatedSteps: 4, riskLevel: "medium", steps: [
      { action_type: "api_call", description: "Fetch calendar events", consent_required: true, params: {} },
      { action_type: "web_screenshot", description: "Display weekly overview", consent_required: false, params: {} },
      { action_type: "api_call", description: "Suggest cancellations", consent_required: true, params: {} },
      { action_type: "api_call", description: "Block focus time", consent_required: true, params: {} },
    ] } },
  { id: "file-organization", icon: "HardDrive", label: "Desktop File Organization", prompt: "Scan downloads, categorize, organize.", category: "Productivity", personas: "both",
    description: "Scan your downloads folder, categorize files, and organize into directories.",
    capabilities: ["File type detection", "Smart categorization", "Directory creation", "Duplicate detection"],
    agentSteps: { estimatedSteps: 4, riskLevel: "medium", steps: [
      { action_type: "file_operation", description: "Scan Downloads folder", consent_required: true, params: {} },
      { action_type: "web_screenshot", description: "Show categorized file list", consent_required: false, params: {} },
      { action_type: "file_operation", description: "Create organized directories", consent_required: true, params: {} },
      { action_type: "file_operation", description: "Move files", consent_required: true, params: {} },
    ] } },
  { id: "summarize-tabs", icon: "BookOpen", label: "Summarize My Open Tabs", prompt: "Summarize all open browser tabs.", category: "Productivity", personas: "both", badge: "fun",
    description: "Read through open tabs, summarize each, and suggest which to close.",
    capabilities: ["Tab content extraction", "AI-powered summarization", "Priority ranking", "Close recommendations"],
    agentSteps: { estimatedSteps: 3, riskLevel: "low", steps: [
      { action_type: "web_screenshot", description: "Capture open tabs", consent_required: true, params: {} },
      { action_type: "api_call", description: "Generate summaries", consent_required: false, params: {} },
      { action_type: "file_operation", description: "Create summary document", consent_required: true, params: {} },
    ] } },
  { id: "negotiate-bill-pro", icon: "Shield", label: "Negotiate a Bill Down", prompt: "Research negotiation scripts and prepare talking points.", category: "Productivity", personas: "both", badge: "fun",
    description: "Research negotiation scripts, draft a cancellation threat email, prepare talking points.",
    capabilities: ["Competitor pricing research", "Negotiation script generation", "Cancellation email drafting", "Talking points document"],
    agentSteps: { estimatedSteps: 4, riskLevel: "low", steps: [
      { action_type: "web_navigate", description: "Research negotiation tips", consent_required: true, params: {} },
      { action_type: "web_screenshot", description: "Capture competitor pricing", consent_required: false, params: {} },
      { action_type: "api_call", description: "Generate negotiation script", consent_required: true, params: {} },
      { action_type: "file_operation", description: "Save talking points", consent_required: true, params: {} },
    ] } },
  { id: "feedback-capture-pro", icon: "FileText", label: "Quick Feedback Capture", prompt: "/task-workspace?task=feedback-capture", category: "Productivity", personas: "both", badge: "new",
    description: "Capture screenshots with inline notes for project feedback.",
    capabilities: ["Screenshot capture", "Inline annotation", "Session-based grouping", "Shareable feedback reports"],
    agentSteps: { estimatedSteps: 3, riskLevel: "low", steps: [
      { action_type: "api_call", description: "Open Feedback capture panel", consent_required: false, params: {} },
      { action_type: "web_screenshot", description: "Capture and annotate", consent_required: false, params: {} },
      { action_type: "api_call", description: "Save review", consent_required: true, params: {} },
    ] } },
  { id: "markdown-to-pdf", icon: "FileText", label: "Markdown to PDF Converter", prompt: "Convert a markdown file into a nicely formatted PDF document.", category: "Productivity", personas: "both", badge: "new",
    description: "Upload a markdown file and get a beautifully formatted PDF with professional typography, headers, code blocks, and tables.",
    capabilities: ["Markdown parsing", "Professional PDF formatting", "Code block styling", "Table rendering", "Custom typography"],
    agentSteps: { estimatedSteps: 5, riskLevel: "low", steps: [
      { action_type: "file_operation", description: "Upload and read the markdown file", consent_required: false, params: {} },
      { action_type: "api_call", description: "Parse markdown structure (headings, lists, code blocks, tables)", consent_required: false, params: {} },
      { action_type: "api_call", description: "Apply professional formatting and typography", consent_required: false, params: {} },
      { action_type: "api_call", description: "Generate the formatted PDF document", consent_required: false, params: {} },
      { action_type: "file_operation", description: "Download the completed PDF", consent_required: true, params: {} },
    ] } },

  { id: "bill-pay", icon: "ShoppingCart", label: "Bill Payment Assistant", prompt: "Navigate to provider websites and pay bills.", category: "Finance", personas: "professional",
    description: "Navigate to provider websites and process pending bill payments safely.",
    capabilities: ["Billing portal navigation", "Balance capture", "Payment processing", "Confirmation screenshots"],
    agentSteps: { estimatedSteps: 5, riskLevel: "high", steps: [
      { action_type: "web_navigate", description: "Open billing portal", consent_required: true, params: {} },
      { action_type: "web_screenshot", description: "Capture balance", consent_required: false, params: {} },
      { action_type: "web_click", description: "Navigate to payment page", consent_required: true, params: {} },
      { action_type: "web_type", description: "Enter payment amount", consent_required: true, params: {} },
      { action_type: "web_click", description: "Submit payment", consent_required: true, params: {} },
    ] } },
  { id: "invoice-generator", icon: "FileText", label: "Invoice Generator", prompt: "Generate and send professional invoices.", category: "Finance", personas: "professional",
    description: "Generate and send professional invoices based on your recent work.",
    capabilities: ["Time entry import", "Invoice PDF generation", "Client email delivery", "Payment tracking"],
    agentSteps: { estimatedSteps: 4, riskLevel: "medium", steps: [
      { action_type: "api_call", description: "Fetch time entries or completed tasks", consent_required: true, params: {} },
      { action_type: "file_operation", description: "Generate invoice PDF", consent_required: true, params: {} },
      { action_type: "web_screenshot", description: "Preview invoice", consent_required: false, params: {} },
      { action_type: "send_email", description: "Email invoice to client", consent_required: true, params: {} },
    ] } },

  // ── Research ──
  { id: "web-research", icon: "Globe", label: "Web Research Report", prompt: "Research a topic and compile a summary with citations.", category: "Research", personas: "both", badge: "popular",
    description: "Research a topic across multiple sources and compile a summary report with citations.",
    capabilities: ["Multi-source research", "Citation extraction", "Key findings synthesis", "Summary report generation"],
    agentSteps: { estimatedSteps: 5, riskLevel: "low", steps: [
      { action_type: "web_navigate", description: "Search for topic", consent_required: true, params: {} },
      { action_type: "web_screenshot", description: "Capture relevant sources", consent_required: false, params: {} },
      { action_type: "web_navigate", description: "Visit top 3 sources", consent_required: true, params: {} },
      { action_type: "web_screenshot", description: "Extract key findings", consent_required: false, params: {} },
      { action_type: "file_operation", description: "Compile summary report", consent_required: true, params: {} },
    ] } },
  { id: "morning-briefing", icon: "Newspaper", label: "Morning News Briefing", prompt: "Industry news briefing delivered to your inbox.", category: "Research", personas: "professional", badge: "staff-pick",
    description: "Scan your industry news, trending topics, and social mentions — get a morning digest.",
    capabilities: ["Industry news scanning", "Trend detection", "Social mention tracking", "Email digest delivery"],
    agentSteps: { estimatedSteps: 4, riskLevel: "low", steps: [
      { action_type: "web_navigate", description: "Visit industry news sites", consent_required: true, params: {} },
      { action_type: "web_screenshot", description: "Capture trending headlines", consent_required: false, params: {} },
      { action_type: "api_call", description: "Summarize into briefing", consent_required: false, params: {} },
      { action_type: "send_email", description: "Send briefing to inbox", consent_required: true, params: {} },
    ] } },

  // ── Social ──
  { id: "social-post", icon: "MessageSquare", label: "Social Media Post", prompt: "Draft and publish a post to X (Twitter).", category: "Social", personas: "professional",
    description: "Draft and publish a post to X with AI-generated copy matched to your voice.",
    capabilities: ["Voice-matched copy generation", "Post preview", "Direct publishing to X"],
    agentSteps: { estimatedSteps: 3, riskLevel: "high", steps: [
      { action_type: "api_call", description: "Generate post copy", consent_required: true, params: {} },
      { action_type: "web_screenshot", description: "Preview draft", consent_required: false, params: {} },
      { action_type: "post_social", description: "Publish post to X", consent_required: true, params: {} },
    ] } },
  { id: "roast-linkedin", icon: "Laugh", label: "Roast My LinkedIn Profile", prompt: "Get a brutally honest LinkedIn profile review.", category: "Social", personas: "both", badge: "fun",
    description: "Brutally honest (but helpful) LinkedIn review with improvement suggestions.",
    capabilities: ["Full profile analysis", "Headline optimization tips", "Photo and banner review", "Section-by-section improvement plan"],
    agentSteps: { estimatedSteps: 3, riskLevel: "low", steps: [
      { action_type: "web_navigate", description: "Open LinkedIn profile", consent_required: true, params: {} },
      { action_type: "web_screenshot", description: "Capture full profile", consent_required: false, params: {} },
      { action_type: "api_call", description: "Generate roast + tips", consent_required: false, params: {} },
    ] } },
  { id: "social-augmentation-pro", icon: "Sparkles", label: "Social Media Augmentation — X, LinkedIn, YouTube", prompt: "/task-workspace?task=social-augmentation", category: "Social", personas: "professional", badge: "new",
    description: "AI-powered reply suggestions on X, LinkedIn, YouTube via right-click overlay.",
    capabilities: ["Voice profile matching", "Right-click reply overlay", "Multi-platform support", "Contextual reply generation"],
    agentSteps: { estimatedSteps: 4, riskLevel: "low", steps: [
      { action_type: "api_call", description: "Load voice profile and context", consent_required: true, params: {} },
      { action_type: "api_call", description: "Activate Social Copilot overlay", consent_required: true, params: {} },
      { action_type: "web_navigate", description: "Navigate to social platform", consent_required: true, params: {} },
      { action_type: "api_call", description: "Right-click augmentation loop", consent_required: false, params: {} },
    ] } },

  // ── Life ──
  { id: "plan-date-night", icon: "Heart", label: "Plan the Perfect Date Night", prompt: "Find restaurants, check movies, draft a reservation.", category: "Life", personas: "both", badge: "fun",
    description: "Find top-rated restaurants, suggest movies, and draft a reservation request.",
    capabilities: ["Restaurant search and ranking", "Movie listings", "Itinerary generation", "Reservation submission"],
    agentSteps: { estimatedSteps: 5, riskLevel: "low", steps: [
      { action_type: "web_navigate", description: "Search restaurants", consent_required: true, params: {} },
      { action_type: "web_screenshot", description: "Capture top 5 options", consent_required: false, params: {} },
      { action_type: "web_navigate", description: "Check movie listings", consent_required: true, params: {} },
      { action_type: "api_call", description: "Generate itinerary", consent_required: false, params: {} },
      { action_type: "web_click", description: "Submit reservation", consent_required: true, params: {} },
    ] } },
  { id: "trip-planner-pro", icon: "Plane", label: "Trip Itinerary Builder", prompt: "Research flights, hotels, and activities.", category: "Life", personas: "both", badge: "popular",
    description: "Research flights, hotels, and activities for your trip — get a day-by-day itinerary.",
    capabilities: ["Flight search", "Hotel comparison", "Activity discovery", "Day-by-day itinerary builder"],
    agentSteps: { estimatedSteps: 5, riskLevel: "low", steps: [
      { action_type: "web_navigate", description: "Search flights", consent_required: true, params: {} },
      { action_type: "web_screenshot", description: "Capture flight options", consent_required: false, params: {} },
      { action_type: "web_navigate", description: "Search hotels", consent_required: true, params: {} },
      { action_type: "web_navigate", description: "Find activities", consent_required: true, params: {} },
      { action_type: "file_operation", description: "Compile itinerary", consent_required: true, params: {} },
    ] } },
  { id: "gift-finder-pro", icon: "Gift", label: "Perfect Gift Finder", prompt: "Research unique gift ideas within your budget.", category: "Life", personas: "both", badge: "fun",
    description: "Tell me about the person and budget — I'll find unique gifts.",
    capabilities: ["Person profile analysis", "Budget-aware search", "Top 10 curated options", "Gift report with links"],
    agentSteps: { estimatedSteps: 4, riskLevel: "low", steps: [
      { action_type: "api_call", description: "Analyze person profile", consent_required: false, params: {} },
      { action_type: "web_navigate", description: "Search for gifts", consent_required: true, params: {} },
      { action_type: "web_screenshot", description: "Capture top 10 options", consent_required: false, params: {} },
      { action_type: "file_operation", description: "Generate gift report", consent_required: true, params: {} },
    ] } },
  { id: "best-local", icon: "MapPin", label: "Find the Best [X] Near Me", prompt: "Find the highest-rated local spot.", category: "Life", personas: "both", badge: "fun",
    description: "Search for the highest-rated local spot — pizza, coffee, barber, you name it.",
    capabilities: ["Google Maps search", "Rating-based ranking", "Review summary", "Direction links"],
    agentSteps: { estimatedSteps: 3, riskLevel: "low", steps: [
      { action_type: "web_navigate", description: "Search Google Maps", consent_required: true, params: {} },
      { action_type: "web_screenshot", description: "Capture top 5 results", consent_required: false, params: {} },
      { action_type: "api_call", description: "Generate ranked recommendation", consent_required: false, params: {} },
    ] } },
  { id: "meal-planner-pro", icon: "Utensils", label: "Weekly Meal Plan + Grocery List", prompt: "Generate a week of healthy meals with shopping list.", category: "Life", personas: "both", badge: "new",
    description: "Week of healthy meals + consolidated shopping list.",
    capabilities: ["7-day meal plan generation", "Grocery list by aisle", "Dietary preference support", "Printable format"],
    agentSteps: { estimatedSteps: 3, riskLevel: "low", steps: [
      { action_type: "api_call", description: "Generate 7-day meal plan", consent_required: false, params: {} },
      { action_type: "api_call", description: "Create grocery list by aisle", consent_required: false, params: {} },
      { action_type: "file_operation", description: "Save meal plan and list", consent_required: true, params: {} },
    ] } },

  // ── Creative ──
  { id: "generate-meme", icon: "Sparkles", label: "Generate a Meme", prompt: "Describe the vibe, get a meme.", category: "Creative", personas: "both", badge: "fun",
    description: "Describe the vibe, get a perfect meme with caption.",
    capabilities: ["Mood-based meme matching", "Template search", "Custom caption generation"],
    agentSteps: { estimatedSteps: 3, riskLevel: "low", steps: [
      { action_type: "api_call", description: "Generate meme concept", consent_required: false, params: {} },
      { action_type: "web_navigate", description: "Find matching template", consent_required: true, params: {} },
      { action_type: "file_operation", description: "Create captioned meme", consent_required: true, params: {} },
    ] } },
  { id: "daily-haiku", icon: "PenTool", label: "Write a Haiku About My Day", prompt: "A haiku from your day's activity.", category: "Creative", personas: "both", badge: "fun",
    description: "Reviews your calendar and emails, then distills your day into a perfect haiku.",
    capabilities: ["Calendar and email review", "Haiku composition", "Daily mood capture"],
    agentSteps: { estimatedSteps: 3, riskLevel: "low", steps: [
      { action_type: "api_call", description: "Fetch today's events", consent_required: true, params: {} },
      { action_type: "api_call", description: "Compose haiku", consent_required: false, params: {} },
      { action_type: "web_screenshot", description: "Display haiku", consent_required: false, params: {} },
    ] } },
  { id: "playlist-generator", icon: "Music", label: "Create a Playlist for My Mood", prompt: "Curated Spotify playlist for your mood.", category: "Creative", personas: "both", badge: "fun",
    description: "Describe your mood or activity and get a curated playlist.",
    capabilities: ["Mood analysis", "Genre matching", "Spotify integration", "Shareable playlist"],
    agentSteps: { estimatedSteps: 3, riskLevel: "low", steps: [
      { action_type: "api_call", description: "Analyze mood and select genres", consent_required: false, params: {} },
      { action_type: "web_navigate", description: "Search Spotify", consent_required: true, params: {} },
      { action_type: "file_operation", description: "Generate playlist with links", consent_required: true, params: {} },
    ] } },
  { id: "resignation-letter", icon: "PenTool", label: "Draft a Resignation Letter", prompt: "Professional, graceful, customized.", category: "Creative", personas: "both", badge: "fun",
    description: "Professional, graceful, and customized to your situation.",
    capabilities: ["Situation-specific drafting", "Professional tone matching", "Polished document output"],
    agentSteps: { estimatedSteps: 2, riskLevel: "low", steps: [
      { action_type: "api_call", description: "Generate resignation letter", consent_required: false, params: {} },
      { action_type: "file_operation", description: "Save polished letter", consent_required: true, params: {} },
    ] } },

  // ── Developer ──
  { id: "document-repo", icon: "FileCode", label: "Document My Repo", prompt: "Generate a comprehensive README for your GitHub repo.", category: "Developer", personas: "professional", badge: "new",
    description: "Read your codebase and generate a comprehensive README with install instructions, API docs, and architecture overview.",
    capabilities: ["Project structure analysis", "README generation", "API documentation", "Architecture overview", "PR creation"],
    agentSteps: { estimatedSteps: 6, riskLevel: "medium", steps: [
      { action_type: "web_navigate", description: "Navigate to your repo", consent_required: true, params: {} },
      { action_type: "web_screenshot", description: "Read project structure", consent_required: false, params: {} },
      { action_type: "api_call", description: "Analyze architecture", consent_required: false, params: {} },
      { action_type: "api_call", description: "Generate README", consent_required: true, params: {} },
      { action_type: "web_click", description: "Create branch", consent_required: true, params: {} },
      { action_type: "web_click", description: "Open PR", consent_required: true, params: {} },
    ] } },
  { id: "audit-dependencies", icon: "Package", label: "Audit & Fix My Dependencies", prompt: "Check for outdated packages and known CVEs.", category: "Developer", personas: "professional", badge: "new",
    description: "Read your package manifest, check for CVEs, and create a prioritized update PR.",
    capabilities: ["Package manifest reading", "CVE database checks", "Prioritized update plan", "Automated PR creation"],
    agentSteps: { estimatedSteps: 6, riskLevel: "medium", steps: [
      { action_type: "web_navigate", description: "Navigate to repo", consent_required: true, params: {} },
      { action_type: "web_screenshot", description: "Read package manifest", consent_required: false, params: {} },
      { action_type: "web_navigate", description: "Check CVE databases", consent_required: true, params: {} },
      { action_type: "api_call", description: "Generate update plan", consent_required: true, params: {} },
      { action_type: "web_click", description: "Create branch", consent_required: true, params: {} },
      { action_type: "web_click", description: "Open PR", consent_required: true, params: {} },
    ] } },

  // ── Creator ──
  { id: "repurpose-everywhere", icon: "Globe", label: "Repurpose & Cross-Post Everywhere", prompt: "Adapt one piece of content for X, LinkedIn, Instagram.", category: "Creator", personas: "professional", badge: "new",
    description: "Adapt content for multiple platforms, then post via browser.",
    capabilities: ["Content format adaptation", "Platform-specific optimization", "Multi-platform posting", "Engagement-optimized copy"],
    agentSteps: { estimatedSteps: 7, riskLevel: "high", steps: [
      { action_type: "web_navigate", description: "Open source content", consent_required: true, params: {} },
      { action_type: "web_screenshot", description: "Capture content", consent_required: false, params: {} },
      { action_type: "api_call", description: "Adapt into platform formats", consent_required: true, params: {} },
      { action_type: "web_navigate", description: "Navigate to X", consent_required: true, params: {} },
      { action_type: "web_navigate", description: "Navigate to LinkedIn", consent_required: true, params: {} },
      { action_type: "web_navigate", description: "Navigate to Instagram", consent_required: true, params: {} },
      { action_type: "web_click", description: "Post with approval", consent_required: true, params: {} },
    ] } },

  // ── Maintenance ──
  { id: "weekly-backup", icon: "Clock", label: "Weekly Data Backup", prompt: "Backup important documents to cloud storage.", category: "Maintenance", personas: "both",
    description: "Back up important documents and project files to cloud storage.",
    capabilities: ["Modified file detection", "Archive compression", "Cloud upload", "Backup verification"],
    agentSteps: { estimatedSteps: 3, riskLevel: "low", steps: [
      { action_type: "file_operation", description: "Identify modified files", consent_required: true, params: {} },
      { action_type: "file_operation", description: "Compress into archive", consent_required: true, params: {} },
      { action_type: "api_call", description: "Upload to cloud storage", consent_required: true, params: {} },
    ] } },
  { id: "password-audit", icon: "Shield", label: "Password Security Audit", prompt: "Check for breached and weak passwords.", category: "Maintenance", personas: "both", badge: "new",
    description: "Check for reused, weak, or breached passwords and suggest replacements.",
    capabilities: ["Breach database checking", "Weak password detection", "Security report generation", "Replacement suggestions"],
    agentSteps: { estimatedSteps: 3, riskLevel: "medium", steps: [
      { action_type: "web_navigate", description: "Check Have I Been Pwned", consent_required: true, params: {} },
      { action_type: "web_screenshot", description: "Capture breach results", consent_required: false, params: {} },
      { action_type: "api_call", description: "Generate security report", consent_required: true, params: {} },
    ] } },

  // ── Business Assessment Pipeline ──
  { id: "business-idea-assessment", icon: "ClipboardCheck", label: "Business Idea Assessment", prompt: "Run a comprehensive 4-stage business idea assessment: idea reframing, viability scan, business plan, and build specification", category: "Strategy", popular: true, personas: "both", badge: "new", premium: true,
    description: "Paste your idea, vision statement, product summary, or meeting notes. Glass runs a 4-stage analysis pipeline — from idea reframing through a full business plan — then generates a build specification you can act on immediately.",
    capabilities: [
      "Stage 1: Idea Reframing — parse any input into a structured business opportunity",
      "Stage 2: Viability Scan — market analysis, competition, feasibility assessment with GO/NO-GO verdict",
      "Stage 3: Business Plan — revenue model, P&L projections, GTM strategy, risk register",
      "Stage 4: Build Spec — actionable build prompt or capability gap report for development",
    ],
    agentSteps: { estimatedSteps: 4, riskLevel: "medium", steps: [
      { action_type: "api_call", description: "Stage 1: Parse and reframe your idea into a structured business opportunity", consent_required: false, params: { stage: 0 } },
      { action_type: "api_call", description: "Stage 2: Viability scan — market, competition, timing, defensibility", consent_required: true, params: { stage: 1 } },
      { action_type: "api_call", description: "Stage 3: Business plan — revenue model, financials, GTM, risks", consent_required: true, params: { stage: 2 } },
      { action_type: "api_call", description: "Stage 4: Build specification or capability gap report", consent_required: true, params: { stage: 3 } },
    ] } },

  // ── Flagship Agent Tasks (One-Click from Dashboard) ──
  { id: "launch-business-site", icon: "Globe", label: "Launch a Business Site", prompt: "Launch a professional website for my business with custom domain, lead capture forms, and business email setup", category: "Digital", popular: true, personas: "professional",
    description: "One-click professional website with your domain, lead capture, and email. Hosted and managed by Glass.",
    capabilities: ["Domain setup and configuration", "Professional page design", "Lead capture form integration", "Business email provisioning", "Mobile-responsive layout", "SEO basics configured", "Analytics tracking installed"],
    agentSteps: { estimatedSteps: 6, riskLevel: "medium", steps: [
      { action_type: "api_call", description: "Collect your business name, industry, and goals", consent_required: false, params: {} },
      { action_type: "api_call", description: "Generate professional website layout and copy", consent_required: false, params: {} },
      { action_type: "api_call", description: "Configure domain and hosting", consent_required: true, params: {} },
      { action_type: "api_call", description: "Set up lead capture forms and email notifications", consent_required: true, params: {} },
      { action_type: "api_call", description: "Configure business email addresses", consent_required: true, params: {} },
      { action_type: "api_call", description: "Publish and verify everything is live", consent_required: true, params: {} },
    ] } },
  { id: "refresh-website", icon: "RefreshCw", label: "Refresh My Website", prompt: "Analyze my current website against modern standards and propose a complete refresh", category: "Digital", personas: "professional",
    description: "Is your site outdated? Glass audits it against modern standards, then rebuilds it — same domain, better everything.",
    capabilities: ["Current site audit and scoring", "Modern standards comparison", "Design refresh proposal", "Content migration plan", "SEO preservation strategy", "Performance optimization", "Mobile-first rebuild"],
    agentSteps: { estimatedSteps: 5, riskLevel: "medium", steps: [
      { action_type: "web_navigate", description: "Crawl and audit your current website", consent_required: true, params: {} },
      { action_type: "api_call", description: "Score against modern design and performance standards", consent_required: false, params: {} },
      { action_type: "api_call", description: "Generate refresh proposal with before/after preview", consent_required: false, params: {} },
      { action_type: "api_call", description: "Migrate content and rebuild pages", consent_required: true, params: {} },
      { action_type: "api_call", description: "Deploy refreshed site and verify", consent_required: true, params: {} },
    ] } },
  { id: "influencer-outreach", icon: "Megaphone", label: "Influencer Outreach", prompt: "Run an influencer outreach campaign: research top influencers in my industry, analyze their content and audience, then draft personalized outreach emails with talking points and a compelling offer", category: "Sales", popular: true, personas: "professional",
    description: "Find, research, and draft personalized outreach to influencers in your niche.",
    capabilities: ["Influencer discovery and ranking", "Channel and audience analysis", "Talking points generation", "Personalized email drafts", "Follow-up sequence planning"],
    agentSteps: { estimatedSteps: 5, riskLevel: "low", steps: [
      { action_type: "api_call", description: "Define your niche, goals, and ideal influencer profile", consent_required: false, params: {} },
      { action_type: "web_navigate", description: "Research and rank top influencers in your industry", consent_required: true, params: {} },
      { action_type: "api_call", description: "Analyze each influencer's content, audience, and engagement", consent_required: false, params: {} },
      { action_type: "api_call", description: "Draft personalized outreach emails with talking points", consent_required: false, params: {} },
      { action_type: "send_email", description: "Review and send outreach emails", consent_required: true, params: {} },
    ] } },

  // ── Debugging Coach ──
  { id: "debugging-coach", icon: "Bug", label: "Debugging Coach", prompt: "Walk me through a structured 8-step debugging methodology to isolate and fix an issue", category: "Technical", popular: true, personas: "both", badge: "new",
    description: "A structured, evidence-based debugging assistant that guides you through the same methodology used by senior debugging engineers — no guessing, no random changes.",
    capabilities: [
      "Step 1: Restate and understand the problem clearly",
      "Step 2: Form ranked hypotheses by probability",
      "Step 3: Isolate the issue — test one variable at a time",
      "Step 4: Verify root cause before applying any fix",
      "Step 5: Apply minimal, controlled fix",
      "Step 6: Test the fix and check for side effects",
      "Step 7: Suggest safeguards to prevent recurrence",
      "Step 8: Document findings and resolution",
    ],
    agentSteps: { estimatedSteps: 8, riskLevel: "low", steps: [
      { action_type: "api_call", description: "Understand: Restate the problem, identify expected vs actual behavior", consent_required: false, params: { phase: "understand" } },
      { action_type: "api_call", description: "Hypothesize: List most likely causes ranked by probability", consent_required: false, params: { phase: "hypothesize" } },
      { action_type: "api_call", description: "Isolate: Break system into parts, narrow down failure point", consent_required: false, params: { phase: "isolate" } },
      { action_type: "api_call", description: "Verify: Confirm root cause with evidence before fixing", consent_required: true, params: { phase: "verify" } },
      { action_type: "api_call", description: "Fix: Apply minimal, controlled change", consent_required: true, params: { phase: "fix" } },
      { action_type: "api_call", description: "Test: Validate fix resolves issue without side effects", consent_required: true, params: { phase: "test" } },
      { action_type: "api_call", description: "Prevent: Recommend safeguards against recurrence", consent_required: false, params: { phase: "prevent" } },
      { action_type: "api_call", description: "Document: Summarize findings, root cause, and resolution", consent_required: false, params: { phase: "document" } },
    ] } },

  // ── Open Source Tool Discovery ──
  { id: "discover-tools", icon: "Telescope", label: "Discover Open Source Tools", prompt: "Search for and evaluate open-source tools, frameworks, and repositories that could solve my problem or enhance my workflow", category: "Technical", popular: true, personas: "both", badge: "new",
    description: "Glass searches GitHub and the open-source ecosystem to find tools that match your needs — then evaluates them for quality, maintenance, and fit.",
    capabilities: [
      "Search GitHub trending and curated repositories",
      "Evaluate project health: stars, contributors, last commit, license",
      "Match tools to your specific use case or tech stack",
      "Compare alternatives side-by-side",
      "Generate integration recommendations",
      "Curated library of vetted tools across categories",
    ],
    agentSteps: { estimatedSteps: 4, riskLevel: "low", steps: [
      { action_type: "api_call", description: "Understand your needs: what problem are you solving?", consent_required: false, params: {} },
      { action_type: "web_navigate", description: "Search GitHub and package registries for matching tools", consent_required: true, params: {} },
      { action_type: "api_call", description: "Evaluate and rank discovered tools by quality and fit", consent_required: false, params: {} },
      { action_type: "api_call", description: "Generate comparison report with integration recommendations", consent_required: false, params: {} },
    ] } },
];

// ═══════════════════════════════════════════════════════════════
// EXTERNAL TASKS — integrated from external projects
// ═══════════════════════════════════════════════════════════════

import { externalTasksAsUnified } from "@/lib/external-task-manifest";

const EXTERNAL_AS_UNIFIED: UnifiedTask[] = externalTasksAsUnified().map(ext => ({
  id: ext.id,
  label: ext.label,
  icon: ext.icon,
  prompt: ext.prompt,
  category: ext.category,
  description: ext.description,
  capabilities: ext.capabilities,
  personas: ext.personas as PersonaTag,
  premium: ext.premium,
  badge: ext.badge as TaskBadge | undefined,
}));

// ═══════════════════════════════════════════════════════════════
// MERGED LIBRARY — single source of truth
// ═══════════════════════════════════════════════════════════════

export const TASK_LIBRARY: UnifiedTask[] = [...PERSONAL_TASKS, ...PROFESSIONAL_TASKS, ...EXTERNAL_AS_UNIFIED];

// ═══════════════════════════════════════════════════════════════
// HELPER FUNCTIONS
// ═══════════════════════════════════════════════════════════════

/** Get tasks visible to a specific persona */
export function getTasksForPersona(persona: "personal" | "professional" | "openclaw"): UnifiedTask[] {
  if (persona === "openclaw") return TASK_LIBRARY; // sees everything
  return TASK_LIBRARY.filter(t => t.personas === persona || t.personas === "both");
}

/** Search across ALL tasks regardless of persona — unified search */
export function searchAllTasks(query: string): UnifiedTask[] {
  if (!query.trim()) return TASK_LIBRARY;
  const q = query.toLowerCase();
  return TASK_LIBRARY.filter(t =>
    t.label.toLowerCase().includes(q) ||
    t.category.toLowerCase().includes(q) ||
    t.prompt.toLowerCase().includes(q) ||
    (t.description || "").toLowerCase().includes(q) ||
    (t.capabilities || []).some(c => c.toLowerCase().includes(q))
  );
}

/** Get all unique categories for a persona */
export function getCategoriesForPersona(persona: "personal" | "professional" | "openclaw"): string[] {
  const tasks = getTasksForPersona(persona);
  return Array.from(new Set(tasks.map(t => t.category)));
}

/** Get premium tasks (for upsell display) */
export function getPremiumTasks(): UnifiedTask[] {
  return TASK_LIBRARY.filter(t => t.premium);
}

/** Get popular tasks for a persona */
export function getPopularTasks(persona: "personal" | "professional" | "openclaw"): UnifiedTask[] {
  return getTasksForPersona(persona).filter(t => t.popular || t.badge === "popular");
}

/** Total task count */
export function getTaskCount(): number {
  return TASK_LIBRARY.length;
}
