import { useState, useMemo, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search, ArrowRight, ArrowLeft, X, Zap, Star, Clock,
  PartyPopper, Baby, Heart, Cake, GraduationCap, Church,
  Users, Trophy, Flower2, Megaphone, Camera, Globe,
  CalendarDays, Utensils, Shirt, Music, Tent, Palette,
  FileText, DollarSign, Car, Home, Stethoscope, BookOpen,
  ShoppingCart, Plane, Phone, MessageCircle, Gift, Mail,
  Dog, TreePine, Dumbbell, Sparkles, Share2, Rocket,
  Plus, Bot, ChevronRight, Settings2, Wand2,
  Smartphone, PhoneCall, MailPlus, Calculator, Upload,
  Shield, Crown
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Switch } from "@/components/ui/switch";

export interface ConsumerTask {
  icon: React.ElementType;
  label: string;
  prompt: string;
  category: string;
  subcategory?: string;
  popular?: boolean;
  /** One-paragraph explainer shown on the detail screen */
  description?: string;
  /** Bullet points of what the agent can do / change */
  capabilities?: string[];
  /** Channel power-ups this task can leverage */
  powerUps?: ("email" | "sms" | "voice" | "app")[];
}

// ── Superpower Discovery Cards ──
// These appear between category sections so users "bump into" capabilities

interface SuperpowerCard {
  id: string;
  icon: React.ElementType;
  accentColor: string;
  title: string;
  subtitle: string;
  description: string;
  cta: string;
  ctaPrompt: string;
  /** Show after this category index */
  afterCategoryIndex: number;
}

const SUPERPOWER_CARDS: SuperpowerCard[] = [
  {
    id: "email",
    icon: MailPlus,
    accentColor: "from-blue-500/10 to-cyan-500/10 border-blue-500/20",
    title: "Your Agent Can Email",
    subtitle: "Give your agents their own email address",
    description: "Agents can send emails on your behalf — follow-ups, thank-you notes, reminders. Set up a custom email domain and your agents become your personal outreach team.",
    cta: "Set Up Agent Email",
    ctaPrompt: "I want to set up a custom email for my agents so they can send messages on my behalf",
    afterCategoryIndex: 1,
  },
  {
    id: "sms",
    icon: Smartphone,
    accentColor: "from-green-500/10 to-emerald-500/10 border-green-500/20",
    title: "Text Your Agent",
    subtitle: "Talk to your agent via SMS",
    description: "Send a text message to tell your agent what to do. 'Hey, remind Sarah about dinner Thursday.' It just works. Your agent gets a phone number you can text anytime.",
    cta: "Enable SMS",
    ctaPrompt: "I want my agent to have a phone number so I can text it instructions and it can text me back",
    afterCategoryIndex: 3,
  },
  {
    id: "voice",
    icon: PhoneCall,
    accentColor: "from-purple-500/10 to-violet-500/10 border-purple-500/20",
    title: "Call Your Agent",
    subtitle: "Voice-powered AI that listens and acts",
    description: "Call your agent like calling a friend. Describe what you need and it gets to work. Driving? Just call and say 'cancel my 3pm and text John I'm running late.'",
    cta: "Enable Voice",
    ctaPrompt: "I want to be able to call my agent by phone and give it voice instructions",
    afterCategoryIndex: 5,
  },
  {
    id: "app",
    icon: Calculator,
    accentColor: "from-orange-500/10 to-amber-500/10 border-orange-500/20",
    title: "Instant Custom Apps",
    subtitle: "Describe it. Glass builds it. You use it.",
    description: "Need a trip expense splitter? A chore chart? A pet-sitter info sheet? Just describe what you want and Glass creates a working mini-app in seconds. No searching app stores, no learning curves.",
    cta: "Build Something",
    ctaPrompt: "I want to build a custom mini-app. Here's what I need:",
    afterCategoryIndex: 7,
  },
];

// ────────────────────────────────────
// The deep consumer task library
// ────────────────────────────────────

export const CONSUMER_TASK_LIBRARY: ConsumerTask[] = [
  // ── Career ──
  { icon: Rocket, label: "Career Intelligence", prompt: "/career", category: "Career", popular: true,
    description: "AI-powered career strategy: discovery chat, resume analysis, career intelligence report, skills roadmap, interview prep, 'Why Me' generator, and outreach planning — all in one flow.",
    capabilities: ["Discovery conversation to understand your goals", "Resume analysis with AI-native translation", "30/60/90 day skills roadmap", "Mock interview practice", "Company-specific 'Why Me' pitch documents", "Networking and outreach plans"],
    powerUps: ["email"] },
  // ── Announcements ──
  { icon: Baby, label: "Baby Announcement", prompt: "Create a beautiful baby announcement page I can share with family and friends", category: "Announcements", popular: true,
    description: "This agent creates a gorgeous, shareable baby announcement page. It walks you through the details — name, date, weight, a photo — then builds a page you can text or email to everyone. No design skills needed.",
    capabilities: ["Customize colors, fonts, and layout", "Add multiple photos or a gallery", "Include a message from the parents", "Generate a shareable link instantly"],
    powerUps: ["email", "sms"] },
  { icon: Heart, label: "Engagement Announcement", prompt: "Create an engagement announcement page with our story and photos", category: "Announcements",
    description: "Share the big news with a beautiful page that tells your story. The agent helps you write it, pick a look, and launch a link you can send to everyone.",
    capabilities: ["Tell your 'how we met' story", "Photo gallery support", "Countdown to the wedding", "Guestbook or well-wishes section"],
    powerUps: ["email"] },
  { icon: Church, label: "Wedding Announcement", prompt: "Create a wedding announcement page with date, venue, and RSVP", category: "Announcements", popular: true,
    description: "A full wedding announcement page with everything your guests need — date, venue, RSVP, registry links. The agent builds it conversationally so it feels like you, not a template.",
    capabilities: ["RSVP tracking with guest counts", "Registry links", "Map and directions", "Photo slideshow"],
    powerUps: ["email", "sms"] },
  { icon: GraduationCap, label: "Graduation Announcement", prompt: "Create a graduation announcement page to celebrate this milestone", category: "Announcements",
    description: "Celebrate the graduate with a shareable page featuring their photo, school, degree, and a personal message. Perfect for sharing with extended family.",
    capabilities: ["School and degree details", "Photo upload", "Personal message section", "Share via link or social"] },
  { icon: Flower2, label: "Memorial / In Memoriam", prompt: "Create a memorial page to honor someone's life and share memories", category: "Announcements", popular: true,
    description: "A dignified, heartfelt memorial page where family and friends can read about someone's life and leave their own memories or messages.",
    capabilities: ["Life story and timeline", "Photo gallery", "Guest memory submissions", "Donation link option"],
    powerUps: ["email"] },
  { icon: Trophy, label: "Retirement Announcement", prompt: "Create a retirement celebration page with career highlights and well-wishes", category: "Announcements",
    description: "Honor a career well-lived. The agent helps you highlight key milestones and create a page where colleagues and friends can leave well-wishes.",
    capabilities: ["Career timeline", "Photo gallery", "Well-wishes section", "Event details if applicable"] },
  { icon: Megaphone, label: "We Moved!", prompt: "Create a 'we moved' announcement with our new address and housewarming details", category: "Announcements",
    description: "Let everyone know you've moved with a fun shareable page. Include your new address, housewarming details, and a map.",
    capabilities: ["New address with map", "Housewarming event RSVP", "Before & after photos", "Gift registry link"] },
  { icon: Dog, label: "New Pet Announcement", prompt: "Create a fun new pet announcement page with photos", category: "Announcements",
    description: "Introduce your new furry (or scaly) family member with a playful announcement page. Because your pet deserves a proper introduction.",
    capabilities: ["Pet photos and fun facts", "Name reveal", "Breed and personality", "Social sharing"] },
  { icon: Sparkles, label: "Gender Reveal", prompt: "Create a gender reveal page for friends and family", category: "Announcements",
    description: "Build a beautiful gender reveal page with an interactive reveal moment. Share the link and let everyone experience the surprise remotely.",
    capabilities: ["Interactive reveal animation", "Photo gallery", "Guest guesses", "Due date countdown"],
    powerUps: ["sms"] },

  // ── Events & RSVPs ──
  { icon: PartyPopper, label: "Birthday Party", prompt: "Create a birthday party invitation with RSVP tracking", category: "Events & RSVPs", popular: true,
    description: "A complete birthday party page with all the details guests need plus built-in RSVP tracking. No more group texts asking 'are you coming?'",
    capabilities: ["RSVP with +1 support", "Food/drink sign-up", "Gift suggestions", "Location map and directions"],
    powerUps: ["email", "sms"] },
  { icon: Cake, label: "Kids' Birthday Party", prompt: "Create a fun kids' birthday party page with themes and RSVP", category: "Events & RSVPs", popular: true,
    description: "A themed party page designed for kids' birthdays — pick a theme, add the details, and parents can RSVP and sign up for snacks in one place.",
    capabilities: ["Fun themed design", "Parent RSVP with kid names", "Snack sign-up", "Allergy notes section"],
    powerUps: ["email", "sms"] },
  { icon: Users, label: "Family Reunion", prompt: "Create a family reunion page with schedule, location, and who's coming", category: "Events & RSVPs", popular: true,
    description: "Organize the whole family in one place. Schedule, location, who's bringing what, and a running headcount — all shareable via a single link.",
    capabilities: ["Multi-day schedule", "Potluck sign-up", "Attendee list", "Accommodation suggestions"],
    powerUps: ["email"] },
  { icon: Utensils, label: "Dinner Party", prompt: "Create a dinner party invitation with menu and RSVP", category: "Events & RSVPs",
    description: "An elegant dinner party invitation with your menu, dietary preference collection, and RSVP — all in a page that sets the tone before guests arrive.",
    capabilities: ["Menu preview", "Dietary preference collection", "RSVP tracking", "Dress code and details"] },
  { icon: PartyPopper, label: "Holiday Party", prompt: "Create a holiday party invitation page with details and RSVP", category: "Events & RSVPs",
    description: "Festive holiday party page with themed design, RSVP, and optional gift exchange coordination. Works for any holiday.",
    capabilities: ["Holiday-themed design", "Gift exchange organizer", "Food sign-up", "RSVP with +1"],
    powerUps: ["email"] },
  { icon: Music, label: "Concert / Music Event", prompt: "Create an event page for a concert or music gathering", category: "Events & RSVPs",
    description: "Promote a local show, recital, or house concert with a sharp event page. Ticket info, lineup, and location all in one link.",
    capabilities: ["Artist/performer lineup", "Ticket or entry info", "Venue map", "Set times"] },
  { icon: Tent, label: "Camping / Outdoor Trip", prompt: "Create a group camping trip page with packing list and sign-up", category: "Events & RSVPs",
    description: "Coordinate a group outdoor adventure. Shared packing list, gear assignments, and carpool sign-up — everyone stays on the same page.",
    capabilities: ["Shared packing list", "Gear assignments", "Carpool coordination", "Itinerary and maps"] },
  { icon: Trophy, label: "Watch Party", prompt: "Create a game day watch party page with food sign-ups and RSVP", category: "Events & RSVPs",
    description: "Game day watch party page with food sign-up, RSVP, and all the details. Just share the link and let the crew coordinate.",
    capabilities: ["Food & drink sign-up", "RSVP tracking", "Game time countdown", "Parking and directions"] },
  { icon: Church, label: "Religious Celebration", prompt: "Create an event page for a baptism, bar mitzvah, or other celebration", category: "Events & RSVPs",
    description: "A respectful, beautiful page for religious milestones — baptisms, bar/bat mitzvahs, first communions, and more. RSVP and details included.",
    capabilities: ["Ceremony and reception details", "RSVP tracking", "Photo gallery", "Gift registry link"] },
  { icon: GraduationCap, label: "Graduation Party", prompt: "Create a graduation party page with photos and RSVP", category: "Events & RSVPs",
    description: "Celebrate the grad with a party page that captures their journey. Photos, party details, and RSVP all in one shareable link.",
    capabilities: ["School photos and highlights", "Party RSVP", "Gift suggestions", "Guest messages"] },

  // ── Teams & Groups ──
  { icon: Trophy, label: "Sports Team Roster", prompt: "Create a team roster page with player info and contact details", category: "Teams & Groups", popular: true,
    description: "A clean team roster page with player info, jersey numbers, and parent contact details. Perfect for coaches to share at the start of the season.",
    capabilities: ["Player profiles with photos", "Parent contact info", "Jersey number assignments", "Season schedule link"],
    powerUps: ["email", "sms"] },
  { icon: Utensils, label: "Snack Sign-Up", prompt: "Create a snack/food sign-up sheet for team games or events", category: "Teams & Groups", popular: true,
    description: "No more group text chaos. A sign-up page where parents can claim dates and items for game-day snacks, end-of-season parties, and more.",
    capabilities: ["Date-by-date sign-up slots", "Item suggestions", "Allergy awareness", "Automatic reminders"],
    powerUps: ["sms"] },
  { icon: CalendarDays, label: "Practice Schedule", prompt: "Create a team practice schedule page parents can check", category: "Teams & Groups",
    description: "A living schedule page that parents can bookmark. Practice times, locations, and any changes — all in one place.",
    capabilities: ["Weekly schedule view", "Location maps", "Rain-out updates", "Coach contact info"],
    powerUps: ["sms"] },
  { icon: Car, label: "Carpool Coordinator", prompt: "Create a carpool sign-up page for team events or school", category: "Teams & Groups",
    description: "Coordinate rides to practices, games, or school. Parents sign up for driving days and everyone can see who's covered.",
    capabilities: ["Driver sign-up by date", "Seat availability", "Pickup/drop-off details", "Contact sharing"] },
  { icon: Users, label: "Club or Group Page", prompt: "Create a page for a club, hobby group, or community organization", category: "Teams & Groups",
    description: "A home base for your club or community group. Meeting schedule, member directory, and announcements — all shareable via one link.",
    capabilities: ["Meeting schedule", "Member directory", "Announcements board", "Join request form"],
    powerUps: ["email"] },
  { icon: DollarSign, label: "Team Fundraiser", prompt: "Create a fundraiser page with goal tracker and how to contribute", category: "Teams & Groups",
    description: "Raise money for the team with a fundraiser page that tracks progress toward your goal. Share the link and watch the thermometer rise.",
    capabilities: ["Goal thermometer", "Contribution tracking", "Donor wall", "Payment link integration"],
    powerUps: ["email"] },
  { icon: Shirt, label: "Uniform / Merch Order", prompt: "Create a team uniform or merch order page with sizes and payment", category: "Teams & Groups",
    description: "Collect uniform or merch orders from the team. Sizes, quantities, and payment — all organized in one page instead of a spreadsheet.",
    capabilities: ["Size selection per item", "Quantity tracking", "Payment collection", "Order deadline countdown"] },

  // ── Photo & Memory Sharing ──
  { icon: Camera, label: "Photo Album", prompt: "Create a shared photo album page for an event or trip", category: "Photo & Memories", popular: true,
    description: "A shareable photo album page for any occasion. Upload your photos, arrange them, and send one link to everyone. No app downloads required.",
    capabilities: ["Drag-and-drop upload", "Multiple layout options", "Caption support", "Guest photo submissions"] },
  { icon: Camera, label: "Vacation Photos", prompt: "Create a vacation photo gallery to share with friends and family", category: "Photo & Memories",
    description: "Turn your vacation photos into a beautiful gallery page. Add captions, organize by day, and share the adventure with one link.",
    capabilities: ["Day-by-day organization", "Photo captions", "Map of locations", "Slideshow mode"] },
  { icon: Baby, label: "Baby's First Year", prompt: "Create a milestone photo gallery for baby's first year", category: "Photo & Memories",
    description: "Document baby's first year with a milestone gallery. Monthly photos, first words, first steps — all in a keepsake page you'll treasure.",
    capabilities: ["Monthly milestone photos", "Milestone tracker", "Growth stats", "Family sharing"] },
  { icon: Heart, label: "Bridal Gallery", prompt: "Create a bridal or wedding photo gallery page", category: "Photo & Memories", popular: true,
    description: "A stunning gallery for wedding or bridal photos. Share with guests, family, and the wedding party. No watermarks, no fees.",
    capabilities: ["Gallery with multiple albums", "Guest downloads", "Password protection option", "Video support"] },
  { icon: Palette, label: "Art Portfolio", prompt: "Create a simple portfolio page to showcase artwork or crafts", category: "Photo & Memories",
    description: "Showcase your art, crafts, or creative work in a clean portfolio page. Perfect for sharing with galleries, clients, or just friends.",
    capabilities: ["Grid and detail views", "Project descriptions", "Contact form", "Social links"] },
  { icon: Camera, label: "Pet Gallery", prompt: "Create a fun photo gallery page for your pet", category: "Photo & Memories",
    description: "Because your pet deserves a photo page. Upload your best shots, add fun captions, and share the cuteness.",
    capabilities: ["Photo gallery", "Fun captions", "Pet bio section", "Social sharing"] },

  // ── Planning & Organizing ──
  { icon: Plane, label: "Trip Planner", prompt: "Help me plan an upcoming trip with itinerary and packing list", category: "Plan & Organize", popular: true,
    description: "Your AI travel assistant. Tell it where you're going and it builds an itinerary, packing list, and budget breakdown. Then you tweak it until it's perfect.",
    capabilities: ["Day-by-day itinerary", "Smart packing list", "Budget tracker", "Booking reminders"],
    powerUps: ["app"] },
  { icon: CalendarDays, label: "Family Calendar", prompt: "Set up a shared family calendar with birthday tracking", category: "Plan & Organize", popular: true,
    description: "A shared family calendar that tracks birthdays, appointments, school events, and more. Everyone in the family gets one link to stay in sync.",
    capabilities: ["Birthday tracking", "Event categories", "Shared access", "Reminder notifications"],
    powerUps: ["sms", "app"] },
  { icon: ShoppingCart, label: "Grocery List", prompt: "Help me create a grocery list for the week", category: "Plan & Organize",
    description: "Tell the agent what meals you're planning (or let it suggest) and it generates an organized grocery list sorted by aisle.",
    capabilities: ["Meal-based generation", "Aisle organization", "Quantity estimates", "Budget tracking"] },
  { icon: Utensils, label: "Meal Planner", prompt: "Help me plan meals for the week with a shopping list", category: "Plan & Organize",
    description: "Plan your meals for the week with AI help. It suggests recipes based on your preferences, then generates the shopping list automatically.",
    capabilities: ["Dietary preference support", "Recipe suggestions", "Auto shopping list", "Leftover optimization"],
    powerUps: ["app"] },
  { icon: Home, label: "Home Project Tracker", prompt: "Help me plan and track a home improvement project", category: "Plan & Organize",
    description: "Planning a renovation, deck build, or home repair? The agent helps you scope the project, estimate materials, and track progress.",
    capabilities: ["Project scope definition", "Material estimates", "Budget tracking", "Progress milestones"],
    powerUps: ["app"] },
  { icon: CalendarDays, label: "Weekly Planner", prompt: "Help me plan my week with priorities and time blocks", category: "Plan & Organize",
    description: "Start your week with a plan. The agent helps you identify priorities, block time, and create a realistic schedule you'll actually follow.",
    capabilities: ["Priority ranking", "Time blocking", "Buffer time", "Review and adjust"] },
  { icon: FileText, label: "Packing List", prompt: "Create a smart packing list for my upcoming trip", category: "Plan & Organize",
    description: "Tell it where you're going, how long, and what activities — it generates a complete packing list with nothing forgotten.",
    capabilities: ["Weather-aware suggestions", "Activity-based items", "Toiletry checklist", "Shareable with travel partners"] },
  { icon: TreePine, label: "Holiday Gift List", prompt: "Help me organize my holiday gift list with budget tracking", category: "Plan & Organize",
    description: "Organize your holiday gift list with budget tracking per person. Never overspend or forget someone again.",
    capabilities: ["Per-person budgets", "Gift ideas", "Purchase tracking", "Total budget view"] },

  // ── Money & Deals ──
  { icon: DollarSign, label: "Budget Tracker", prompt: "Help me set up a simple budget tracker for the month", category: "Money & Deals", popular: true,
    description: "A simple monthly budget the agent sets up based on your income and priorities. Track spending categories and see where your money goes.",
    capabilities: ["Income-based setup", "Category tracking", "Spending alerts", "Monthly comparison"],
    powerUps: ["app"] },
  { icon: ShoppingCart, label: "Find a Better Deal", prompt: "Help me find a better price on something I'm buying", category: "Money & Deals",
    description: "Tell the agent what you're buying and it searches for better prices, coupon codes, and alternative products that save you money.",
    capabilities: ["Price comparison", "Coupon code search", "Alternative suggestions", "Price history"] },
  { icon: FileText, label: "Bill Reminder", prompt: "Set up bill reminders so I never miss a payment", category: "Money & Deals",
    description: "Enter your bills once and the agent sets up reminders so you never miss a payment or get hit with a late fee again.",
    capabilities: ["Recurring reminders", "Due date tracking", "Payment confirmation", "Annual overview"],
    powerUps: ["sms", "email"] },
  { icon: DollarSign, label: "Subscription Audit", prompt: "Help me audit my subscriptions and find ones to cancel", category: "Money & Deals",
    description: "List your subscriptions and the agent helps you identify ones you're not using, calculates annual savings, and suggests what to cut.",
    capabilities: ["Subscription inventory", "Usage assessment", "Annual cost calculation", "Cancel recommendations"] },
  { icon: Car, label: "Insurance Comparison", prompt: "Help me compare insurance quotes for the best deal", category: "Money & Deals",
    description: "Organize insurance quotes side-by-side so you can compare coverage, deductibles, and premiums. The agent highlights the best value.",
    capabilities: ["Side-by-side comparison", "Coverage analysis", "Deductible calculator", "Recommendation summary"],
    powerUps: ["app"] },
  { icon: DollarSign, label: "Savings Goal", prompt: "Help me set up and track a savings goal", category: "Money & Deals",
    description: "Set a savings goal with a target date and the agent calculates how much to save per week or month. Track your progress visually.",
    capabilities: ["Goal calculator", "Weekly/monthly targets", "Progress tracking", "Milestone celebrations"],
    powerUps: ["app"] },

  // ── Health & Wellness ──
  { icon: Stethoscope, label: "Doctor Visit Prep", prompt: "Help me prepare questions for my doctor appointment", category: "Health & Wellness", popular: true,
    description: "Prepare for your doctor's appointment with organized questions, symptom notes, and medication lists. Walk in confident, walk out informed.",
    capabilities: ["Question organizer", "Symptom timeline", "Medication list", "Follow-up tracker"],
    powerUps: ["app"] },
  { icon: Dumbbell, label: "Fitness Plan", prompt: "Help me create a simple weekly fitness routine", category: "Health & Wellness",
    description: "Tell the agent your fitness level and goals, and it creates a realistic weekly routine you can actually stick to.",
    capabilities: ["Personalized to fitness level", "Progressive difficulty", "Rest day scheduling", "Exercise descriptions"],
    powerUps: ["sms"] },
  { icon: Utensils, label: "Healthy Eating Plan", prompt: "Help me plan healthier meals this week", category: "Health & Wellness",
    description: "Get a week of healthy meal ideas based on your preferences and dietary needs. Includes a shopping list so there's no excuse.",
    capabilities: ["Dietary preference support", "Calorie-aware options", "Shopping list", "Prep time estimates"] },
  { icon: FileText, label: "Medication Tracker", prompt: "Help me set up medication reminders and tracking", category: "Health & Wellness",
    description: "Track medications, dosages, and schedules in one place. The agent sets up reminders so you never miss a dose.",
    capabilities: ["Medication schedule", "Dosage tracking", "Refill reminders", "Side effect notes"],
    powerUps: ["sms", "voice", "app"] },
  { icon: Stethoscope, label: "Symptom Journal", prompt: "Help me track symptoms to discuss with my doctor", category: "Health & Wellness",
    description: "Log symptoms over time with severity, triggers, and notes. Bring a clear picture to your next doctor's appointment.",
    capabilities: ["Daily symptom logging", "Severity tracking", "Trigger identification", "Printable summary"],
    powerUps: ["app"] },

  // ── Stay in Touch ──
  { icon: Heart, label: "Remember Birthdays", prompt: "Help me track important dates for friends and family", category: "Stay in Touch", popular: true,
    description: "Never forget a birthday, anniversary, or important date again. The agent tracks them all and reminds you with gift suggestions.",
    capabilities: ["Date tracking", "Advance reminders", "Gift suggestions", "Relationship notes"],
    powerUps: ["sms", "email"] },
  { icon: MessageCircle, label: "Draft a Thoughtful Message", prompt: "Help me write a message to someone I care about", category: "Stay in Touch",
    description: "Sometimes you know you should reach out but don't know what to say. The agent helps you draft something genuine — not generic.",
    capabilities: ["Tone matching", "Context-aware drafts", "Multiple versions", "Send reminders"],
    powerUps: ["email"] },
  { icon: Gift, label: "Find the Perfect Gift", prompt: "Help me find a gift for someone special", category: "Stay in Touch",
    description: "Tell the agent about the person and occasion and it suggests thoughtful, personalized gift ideas within your budget.",
    capabilities: ["Personality-based suggestions", "Budget filtering", "Occasion matching", "Purchase links"] },
  { icon: Phone, label: "Catch Up Call Reminder", prompt: "Glass, remind me to call people I haven't talked to in a while", category: "Stay in Touch",
    description: "The agent tracks who you haven't connected with recently and nudges you to reach out. Because relationships need maintenance.",
    capabilities: ["Contact frequency tracking", "Gentle reminders", "Talking point suggestions", "Call log notes"],
    powerUps: ["sms", "voice"] },
  { icon: Mail, label: "Thank You Notes", prompt: "Help me write thank you notes for recent gifts or kindnesses", category: "Stay in Touch",
    description: "The agent helps you write genuine thank-you notes — personalized, not cookie-cutter. Track who you've thanked and who's still on the list.",
    capabilities: ["Personalized drafts", "Tracking list", "Multiple formats", "Batch mode"],
    powerUps: ["email"] },
  { icon: Heart, label: "Anniversary Planner", prompt: "Help me plan something special for an anniversary", category: "Stay in Touch",
    description: "Plan something memorable. The agent suggests ideas based on your budget, interests, and how much time you have to prepare.",
    capabilities: ["Budget-aware ideas", "Reservation help", "Gift suggestions", "Timeline planning"] },

  // ── Learning & Research ──
  { icon: BookOpen, label: "Research a Topic", prompt: "Help me research a topic I'm curious about", category: "Learn & Research", popular: true,
    description: "Curious about something? The agent does deep research, summarizes findings, and gives you a clear overview with sources.",
    capabilities: ["Web research", "Source citations", "Summary report", "Follow-up questions"] },
  { icon: BookOpen, label: "School Finder", prompt: "Help me research and compare schools in my area", category: "Learn & Research",
    description: "Compare schools by ratings, programs, distance, and reviews. The agent organizes everything so you can make an informed choice.",
    capabilities: ["Side-by-side comparison", "Rating aggregation", "Distance calculation", "Program details"],
    powerUps: ["app"] },
  { icon: ShoppingCart, label: "Product Comparison", prompt: "Help me compare products before I buy", category: "Learn & Research",
    description: "Before you buy, let the agent compare products on price, features, and reviews. Make the smart choice without hours of research.",
    capabilities: ["Feature comparison", "Price tracking", "Review synthesis", "Winner recommendation"],
    powerUps: ["app"] },
  { icon: Home, label: "Neighborhood Research", prompt: "Help me research a neighborhood I'm thinking about moving to", category: "Learn & Research",
    description: "Thinking about a move? The agent researches the neighborhood — schools, safety, amenities, commute times — and gives you the full picture.",
    capabilities: ["Safety data", "School ratings", "Commute analysis", "Amenity mapping"] },
  { icon: BookOpen, label: "Book Recommendations", prompt: "Help me find books I'd enjoy based on what I've liked", category: "Learn & Research",
    description: "Tell the agent what you've enjoyed reading and it finds your next great read. Better than scrolling bestseller lists.",
    capabilities: ["Taste matching", "Genre exploration", "Reading list builder", "Review summaries"] },
  { icon: Car, label: "Car Research", prompt: "Help me research and compare cars I'm considering", category: "Learn & Research",
    description: "Compare cars on price, reliability, features, and ownership costs. The agent does the homework so you can focus on test drives.",
    capabilities: ["Model comparison", "Reliability data", "Cost of ownership", "Best deals nearby"],
    powerUps: ["app"] },

  // ── Create & Share ──
  { icon: Share2, label: "Share a Link Page", prompt: "Create a simple shareable page with links and info", category: "Create & Share", popular: true,
    description: "A simple page with your links, info, and whatever you want to share. Think Linktree, but made by you in 60 seconds.",
    capabilities: ["Custom link list", "Bio section", "Social links", "Custom design"],
    powerUps: ["app"] },
  { icon: Globe, label: "Personal Landing Page", prompt: "Create a simple personal landing page with my bio and links", category: "Create & Share",
    description: "Your personal corner of the internet. A clean landing page with your bio, links, and whatever you want the world to see.",
    capabilities: ["Bio and photo", "Social links", "Portfolio section", "Contact form"],
    powerUps: ["email", "app"] },
  { icon: FileText, label: "Resume / CV Page", prompt: "Create a simple online resume page I can share", category: "Create & Share",
    description: "Turn your resume into a shareable web page. Clean, professional, and always up to date. Share a link instead of a PDF.",
    capabilities: ["Professional layout", "Experience timeline", "Skills section", "Download as PDF option"],
    powerUps: ["app"] },
  { icon: Rocket, label: "Side Project Page", prompt: "Create a page to showcase a side project or idea", category: "Create & Share",
    description: "Got a side project? Give it a proper page. The agent helps you describe it, show screenshots, and share it with the world.",
    capabilities: ["Project description", "Screenshot gallery", "Tech stack / details", "Call to action"],
    powerUps: ["app"] },
  { icon: Palette, label: "Portfolio Page", prompt: "Create a simple portfolio to showcase my work", category: "Create & Share",
    description: "A portfolio page that makes your work shine. Upload projects, add descriptions, and share one link with clients or employers.",
    capabilities: ["Project showcase", "Categorization", "Client testimonials", "Contact info"],
    powerUps: ["email", "app"] },

  // ── Life Admin ──
  { icon: Home, label: "Handle a Bill", prompt: "Help me manage a bill or subscription renewal", category: "Life Admin",
    description: "Deal with that bill you've been avoiding. The agent helps you understand it, find better options, and take action.",
    capabilities: ["Bill breakdown", "Alternative suggestions", "Payment scheduling", "Dispute drafting"],
    powerUps: ["email", "voice"] },
  { icon: Car, label: "Book a Service", prompt: "Help me schedule a car service or repair appointment", category: "Life Admin",
    description: "The agent helps you find service providers, compare prices, and schedule appointments. Less phone tag, more done.",
    capabilities: ["Provider search", "Price comparison", "Appointment scheduling", "Reminder setup"],
    powerUps: ["voice", "sms"] },
  { icon: FileText, label: "Organize Documents", prompt: "Help me organize important documents and know where everything is", category: "Life Admin",
    description: "Finally get your important documents organized. The agent creates a system and checklist so you always know where everything is.",
    capabilities: ["Document checklist", "Category system", "Location tracking", "Digital backup plan"],
    powerUps: ["app"] },
  { icon: Star, label: "Set a Personal Goal", prompt: "Help me define and track a personal goal", category: "Life Admin",
    description: "Turn a vague intention into a concrete plan. The agent helps you define the goal, set milestones, and track progress.",
    capabilities: ["SMART goal framework", "Milestone planning", "Progress tracking", "Accountability check-ins"],
    powerUps: ["sms"] },
  { icon: Mail, label: "Catch Up on Messages", prompt: "Help me draft replies to people waiting on me", category: "Life Admin",
    description: "Got a pile of messages you haven't replied to? The agent helps you draft thoughtful replies so you can clear the backlog.",
    capabilities: ["Priority sorting", "Draft suggestions", "Tone matching", "Batch processing"],
    powerUps: ["email"] },

  // ── Instant Apps (new — "bumping into" the capability) ──
  { icon: Calculator, label: "Trip Expense Splitter", prompt: "Build me a calculator that splits trip expenses fairly among friends", category: "Instant Apps", popular: true,
    description: "No more awkward 'who owes what' conversations. Describe your trip, who went, and what was paid — the agent builds a working expense splitter you can share.",
    capabilities: ["Multi-person tracking", "Uneven split support", "Settlement summary", "Shareable results link"],
    powerUps: ["app", "sms"] },
  { icon: FileText, label: "Chore Chart", prompt: "Create a family chore chart that tracks who does what this week", category: "Instant Apps",
    description: "A simple chore chart the whole family can see. Assign tasks, track completion, and keep things fair. Shareable via one link.",
    capabilities: ["Assignable tasks", "Completion tracking", "Weekly rotation", "Point system option"],
    powerUps: ["app", "sms"] },
  { icon: Dog, label: "Pet Sitter Info Sheet", prompt: "Create a pet sitter info sheet with everything they need to know", category: "Instant Apps",
    description: "Going out of town? Generate a complete pet-sitter info sheet — feeding schedule, vet info, emergency contacts, quirks — all in one shareable page.",
    capabilities: ["Feeding schedule", "Medication details", "Vet contact info", "House rules and quirks"],
    powerUps: ["app"] },
  { icon: FileText, label: "Compare Two Spreadsheets", prompt: "Help me compare two spreadsheets and find differences", category: "Instant Apps",
    description: "Upload two spreadsheets and the agent finds every difference — added rows, changed values, missing data. No formulas needed.",
    capabilities: ["Side-by-side diff", "Change highlighting", "Export results", "Column matching"],
    powerUps: ["app"] },
  { icon: DollarSign, label: "Tip Calculator", prompt: "Build me a tip calculator with split options", category: "Instant Apps",
    description: "A quick tip calculator that handles splits, custom percentages, and per-person totals. Simple, fast, done.",
    capabilities: ["Custom tip %", "Per-person split", "Tax handling", "Round-up option"],
    powerUps: ["app"] },
  { icon: CalendarDays, label: "Countdown Timer", prompt: "Create a countdown page for an important date", category: "Instant Apps",
    description: "Pick a date, pick a look, and share a countdown page. Great for weddings, vacations, product launches, or just Friday.",
    capabilities: ["Custom design", "Shareable link", "Multiple time units", "Background image"],
    powerUps: ["app"] },

  // ── Legal Docs (AI-drafted, disclaimer included) ──
  { icon: Shield, label: "Draft a Will", prompt: "Help me create a basic will draft I can review with a lawyer", category: "Legal Docs", popular: true,
    description: "Most people have no will at all. This agent walks you through the key decisions — beneficiaries, executor, guardianship — and produces a structured draft. Not a substitute for a lawyer, but infinitely better than nothing.",
    capabilities: ["Guided Q&A for key decisions", "Beneficiary assignments", "Executor designation", "Guardianship for minors"],
    powerUps: ["app"] },
  { icon: Shield, label: "Power of Attorney", prompt: "Help me draft a power of attorney document", category: "Legal Docs",
    description: "Designate someone to make decisions on your behalf if you can't. The agent guides you through the types (financial, medical, durable) and produces a clean draft.",
    capabilities: ["Financial vs medical POA", "Agent designation", "Scope limitations", "Revocation clause"],
    powerUps: ["app"] },
  { icon: Shield, label: "Living Will / Advance Directive", prompt: "Help me create a living will or advance healthcare directive", category: "Legal Docs",
    description: "Document your healthcare wishes in case you can't communicate them. The agent asks the right questions so your loved ones and doctors know your preferences.",
    capabilities: ["Treatment preferences", "DNR decisions", "Organ donation wishes", "Healthcare proxy designation"],
    powerUps: ["app"] },
  { icon: FileText, label: "LLC Operating Agreement", prompt: "Help me draft a basic LLC operating agreement", category: "Legal Docs",
    description: "Starting an LLC? The agent creates a structured operating agreement covering ownership, roles, profit sharing, and dissolution. A solid starting point before your attorney reviews.",
    capabilities: ["Member roles and ownership %", "Profit distribution", "Voting rights", "Dissolution terms"],
    powerUps: ["app"] },
  { icon: FileText, label: "NDA / Confidentiality Agreement", prompt: "Help me draft a non-disclosure agreement", category: "Legal Docs",
    description: "Need an NDA before sharing your idea? The agent generates a mutual or one-way NDA covering confidential information, duration, and remedies.",
    capabilities: ["Mutual or one-way", "Definition of confidential info", "Term and duration", "Breach remedies"],
    powerUps: ["app", "email"] },
  { icon: FileText, label: "Freelance Contract", prompt: "Help me draft a freelance or independent contractor agreement", category: "Legal Docs",
    description: "Protect yourself and your clients with a clear contract covering scope, payment, IP, and termination. Better than a handshake.",
    capabilities: ["Scope of work", "Payment terms", "IP ownership", "Termination clause"],
    powerUps: ["app", "email"] },
  { icon: FileText, label: "Patent Assistant", prompt: "Help me prepare a complete patent application package for my invention — from idea capture through prior art search, claims drafting, and attorney-ready brief", category: "Legal Docs", popular: true,
    description: "The full patent preparation workflow in one agent task. Captures your invention concept, searches prior art, drafts a specification with claims, assesses novelty risk per claim, and produces an attorney engagement brief with specific questions and filing strategy. What normally costs $15K–$30K in attorney hours, distilled to a high-quality starting point.",
    capabilities: ["Structured invention interview", "Automated prior art search", "Specification with independent + dependent claims", "Per-claim risk assessment", "Attorney engagement brief with questions", "Filing strategy recommendation (single vs. multiple applications)", "Trade secret vs. patent analysis", "Existing draft review and improvement suggestions"],
    powerUps: ["app"] },
  { icon: FileText, label: "Patent Draft Review", prompt: "I have an existing patent draft — review it, identify weak claims, missing prior art gaps, and suggest specific improvements for my attorney", category: "Legal Docs",
    description: "Already have a patent draft from another source? This agent reviews it for claim strength, identifies prior art risks, suggests language improvements, flags missing claims, and produces a redlined recommendation document your attorney can act on immediately.",
    capabilities: ["Claim-by-claim strength assessment", "Prior art gap analysis", "Language and scope recommendations", "Missing claims identification", "Attorney-ready improvement memo"],
    powerUps: ["app"] },
  { icon: FileText, label: "Website Audit Agent", prompt: "Crawl my website and produce a comprehensive QA audit — find broken links, dead ends, UX logic gaps, accessibility issues, and missing content", category: "Digital", popular: true,
    description: "The human QA tester + automated crawler in one agent. Crawls your entire site, reasons about each page like a real user would, and produces an actionable audit report. Finds what Lighthouse misses: logic gaps, incomplete flows, confusing navigation, orphaned pages, and UX friction points.",
    capabilities: ["Full site crawl with dead link detection", "UX flow analysis — identifies dead ends and confusing paths", "Accessibility compliance check (WCAG 2.1)", "SEO audit (meta tags, headings, structured data)", "Performance flags (large images, render-blocking resources)", "Content completeness check (placeholder text, missing images)", "Mobile responsiveness verification", "Prioritized fix list with severity ratings"],
    powerUps: ["app", "email"] },
  { icon: FileText, label: "Website Audit Review", prompt: "I have an existing website audit report — review it, validate the findings, prioritize fixes, and create an implementation plan", category: "Digital",
    description: "Already have an audit from another tool or agency? This agent reviews the findings, validates they're still current issues, re-prioritizes by business impact, and produces a developer-ready implementation plan with estimated effort per fix.",
    capabilities: ["Finding validation and currency check", "Business impact prioritization", "Developer-ready fix specifications", "Effort estimation per issue", "Implementation roadmap"],
    powerUps: ["app"] },
  { icon: FileText, label: "Lease Agreement", prompt: "Help me draft a residential lease agreement", category: "Legal Docs",
    description: "A structured lease covering rent, deposit, maintenance, and house rules. Whether you're a landlord or tenant, know what should be in there.",
    capabilities: ["Rent and deposit terms", "Maintenance responsibilities", "Pet and guest policies", "Early termination clause"],
    powerUps: ["app"] },

  // ── Human Hygiene (Personal Life Admin) ──
  { icon: Crown, label: "Cancel My Subscriptions", prompt: "Help me find and cancel subscriptions I'm not using", category: "Human Hygiene", popular: true,
    description: "The agent helps you inventory every subscription, calculate what you're really spending, and then cancel the ones you choose — with step-by-step instructions or direct action.",
    capabilities: ["Subscription discovery", "Annual cost calculation", "Cancel instructions per service", "Agent can cancel for you"],
    powerUps: ["voice", "email"] },
  { icon: Shield, label: "Cancel a Credit Card", prompt: "Help me cancel a credit card and handle the process", category: "Human Hygiene",
    description: "Canceling a card is more than cutting it up. The agent walks you through moving autopay, redeeming points, calling the issuer, and confirming closure.",
    capabilities: ["Autopay migration checklist", "Points/rewards check", "Call script for issuer", "Confirmation tracking"],
    powerUps: ["voice"] },
  { icon: FileText, label: "Organize My Passwords", prompt: "Help me audit and organize my passwords and accounts", category: "Human Hygiene", popular: true,
    description: "Which accounts do you actually use? Which have weak passwords? The agent helps you audit, categorize, and create a plan to secure your digital life.",
    capabilities: ["Account inventory", "Weak password identification", "Password manager setup guide", "2FA recommendations"],
    powerUps: ["app"] },
  { icon: Mail, label: "Unsubscribe from Junk Email", prompt: "Help me mass unsubscribe from newsletters and junk email", category: "Human Hygiene",
    description: "Take back your inbox. The agent identifies newsletter and promotional subscriptions and helps you unsubscribe from the ones cluttering your life.",
    capabilities: ["Email audit", "Bulk unsubscribe", "Keep vs delete decisions", "Inbox zero plan"],
    powerUps: ["email"] },
  { icon: Phone, label: "Negotiate a Bill", prompt: "Help me negotiate a lower rate on a bill (cable, internet, insurance)", category: "Human Hygiene", popular: true,
    description: "The agent researches competitor rates, drafts a call script, and coaches you through negotiating a lower bill. Most people save 20-30%.",
    capabilities: ["Competitor rate research", "Call script generation", "Objection responses", "Follow-up if needed"],
    powerUps: ["voice"] },
  { icon: Home, label: "Declutter a Room", prompt: "Help me systematically declutter and organize a room", category: "Human Hygiene",
    description: "Pick a room and the agent gives you a step-by-step declutter plan. Keep, donate, trash — with decisions made easier by guided questions.",
    capabilities: ["Room-by-room plan", "Keep/donate/trash framework", "Before/after tracking", "Donation drop-off locations"],
    powerUps: ["app"] },
  { icon: Car, label: "Renew My Registration", prompt: "Help me renew my car registration and handle the paperwork", category: "Human Hygiene",
    description: "The agent looks up your state's process, tells you what you need, and walks you through renewal — online or in person.",
    capabilities: ["State-specific instructions", "Document checklist", "Online vs in-person options", "Deadline reminders"],
    powerUps: ["sms"] },
  { icon: Stethoscope, label: "Find a Doctor", prompt: "Help me find a new doctor that accepts my insurance", category: "Human Hygiene",
    description: "The agent helps you search for in-network providers, check ratings, and book an appointment. No more calling 10 offices.",
    capabilities: ["Insurance network check", "Rating comparison", "Speciality matching", "Appointment booking help"],
    powerUps: ["voice"] },
  { icon: DollarSign, label: "Check My Credit Report", prompt: "Help me check my credit report and understand what's on it", category: "Human Hygiene",
    description: "Walk through getting your free annual credit report and understanding what's on it — errors, old accounts, and what affects your score.",
    capabilities: ["Free report access guide", "Error identification", "Dispute letter drafts", "Score improvement tips"],
    powerUps: ["app"] },

  // ── Business Hygiene ──
  { icon: Settings2, label: "Audit My SaaS Stack", prompt: "Help me audit our business SaaS subscriptions and find waste", category: "Business Hygiene", popular: true,
    description: "Most businesses are paying for tools nobody uses. The agent helps you inventory every SaaS subscription, identify overlap, and calculate real savings.",
    capabilities: ["SaaS inventory", "Usage assessment", "Overlap detection", "Annual savings calculation"],
    powerUps: ["app", "email"] },
  { icon: FileText, label: "Update Business Licenses", prompt: "Help me check which business licenses need renewal", category: "Business Hygiene",
    description: "Don't let a lapsed license shut you down. The agent checks your registrations, licenses, and permits and flags what's due for renewal.",
    capabilities: ["License inventory", "Expiration tracking", "Renewal instructions", "Deadline reminders"],
    powerUps: ["sms", "email"] },
  { icon: Shield, label: "Privacy Policy Generator", prompt: "Help me create or update our website privacy policy", category: "Business Hygiene",
    description: "The agent asks about your data practices and generates a GDPR/CCPA-aware privacy policy. Better than copying someone else's.",
    capabilities: ["Data practice questionnaire", "GDPR compliance", "CCPA compliance", "Cookie policy"],
    powerUps: ["app"] },
  { icon: FileText, label: "Terms of Service Draft", prompt: "Help me draft terms of service for our website or app", category: "Business Hygiene",
    description: "A structured ToS covering user conduct, liability, IP, and termination. The agent tailors it to your specific product or service.",
    capabilities: ["User conduct rules", "Liability limitations", "IP ownership", "Termination and refund terms"],
    powerUps: ["app"] },
  { icon: DollarSign, label: "Vendor Contract Review", prompt: "Help me review a vendor contract and flag potential issues", category: "Business Hygiene",
    description: "Paste in a vendor contract and the agent highlights key terms, potential risks, and clauses you should negotiate before signing.",
    capabilities: ["Key term extraction", "Risk flagging", "Negotiation suggestions", "Comparison to market standard"],
    powerUps: ["app"] },
  { icon: Users, label: "Employee Handbook Starter", prompt: "Help me create a basic employee handbook", category: "Business Hygiene",
    description: "A structured starting point for an employee handbook covering policies, benefits, conduct, and compliance. Customize for your team.",
    capabilities: ["PTO and leave policies", "Code of conduct", "Benefits overview", "Compliance sections"],
    powerUps: ["app"] },
  { icon: Mail, label: "Clean Up Business Email", prompt: "Help me organize and clean up our business email accounts", category: "Business Hygiene",
    description: "Audit distribution lists, shared inboxes, and unused accounts. The agent helps you clean up, consolidate, and secure your business email.",
    capabilities: ["Account audit", "Distribution list cleanup", "Forwarding rules", "Security recommendations"],
    powerUps: ["email"] },
  { icon: DollarSign, label: "Tax Prep Checklist", prompt: "Help me organize documents for business tax preparation", category: "Business Hygiene", popular: true,
    description: "Never scramble at tax time again. The agent creates a personalized checklist of documents, deductions, and deadlines based on your business type.",
    capabilities: ["Document checklist by entity type", "Deduction reminders", "Quarterly deadline tracking", "CPA prep package"],
    powerUps: ["app"] },

  // ── Social Media ──
  { icon: Sparkles, label: "Social Media Augmentation", prompt: "/task-workspace?task=social-augmentation", category: "Social Media", popular: true,
    description: "Load your context and voice, then get AI-powered reply suggestions and post improvements on X (Twitter), LinkedIn, YouTube, Facebook, and any social platform.",
    capabilities: ["Load your voice profile and goals", "AI-improved replies on any platform", "Right-click augmentation via overlay", "Platform-aware tone adaptation"],
    powerUps: ["app"] },
  { icon: MessageCircle, label: "Draft Social Posts", prompt: "Help me draft a week of social media posts for my accounts on X, LinkedIn, and Facebook", category: "Social Media",
    description: "The agent interviews you about your goals and audience, then drafts a full week of platform-specific posts. Edit, approve, and you're done.",
    capabilities: ["Platform-specific formatting", "Hashtag suggestions", "Posting schedule", "Engagement hooks"],
    powerUps: ["app"] },
  { icon: Globe, label: "Social Media Bio Refresh", prompt: "Help me rewrite my social media bios across all platforms to be more compelling", category: "Social Media",
    description: "Your bio is your first impression. The agent analyzes your current bios and rewrites them for each platform's unique style and character limits.",
    capabilities: ["Platform-specific bios", "Character limit optimization", "Keyword optimization", "Consistent branding"] },
  { icon: Search, label: "Social Media Audit", prompt: "Audit my social media presence and give me actionable improvements", category: "Social Media",
    description: "The agent reviews your profiles, recent posts, and engagement patterns, then gives you a prioritized list of improvements to grow your presence.",
    capabilities: ["Profile completeness check", "Content mix analysis", "Engagement pattern review", "Competitor benchmarking"],
    powerUps: ["app"] },

  // ── Feedback & Annotation ──
  { icon: Camera, label: "Visual Feedback & Annotation", prompt: "/task-workspace?task=feedback-capture", category: "Productivity", popular: true,
    description: "Capture screenshots with inline notes to share feedback on a website, document, or project. Generates a shareable report with visuals and commentary.",
    capabilities: ["Screenshot capture with notes", "Drag-and-drop panel", "Session-based grouping", "Save and share reports"],
    powerUps: ["app"] },
];
// Extract unique categories
const ALL_CATEGORIES = Array.from(new Set(CONSUMER_TASK_LIBRARY.map(t => t.category)));

// ── Power-up badge renderer ──
const POWER_UP_META: Record<string, { label: string; color: string; icon: React.ElementType }> = {
  email: { label: "Email", color: "bg-blue-500/10 text-blue-600 border-blue-500/20", icon: MailPlus },
  sms: { label: "SMS", color: "bg-green-500/10 text-green-600 border-green-500/20", icon: Smartphone },
  voice: { label: "Voice", color: "bg-purple-500/10 text-purple-600 border-purple-500/20", icon: PhoneCall },
  app: { label: "App", color: "bg-orange-500/10 text-orange-600 border-orange-500/20", icon: Calculator },
};

function PowerUpBadges({ powerUps }: { powerUps?: string[] }) {
  if (!powerUps || powerUps.length === 0) return null;
  return (
    <div className="flex gap-1 flex-wrap">
      {powerUps.map(p => {
        const meta = POWER_UP_META[p];
        if (!meta) return null;
        return (
          <span key={p} className={`inline-flex items-center gap-0.5 text-[9px] font-medium px-1.5 py-0.5 rounded-full border ${meta.color}`}>
            <meta.icon className="w-2.5 h-2.5" />
            {meta.label}
          </span>
        );
      })}
    </div>
  );
}

interface ConsumerTaskLibraryProps {
  onSelectTask: (prompt: string) => void;
}

export default function ConsumerTaskLibrary({ onSelectTask }: ConsumerTaskLibraryProps) {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [selectedTask, setSelectedTask] = useState<ConsumerTask | null>(null);
  const [showShareFlow, setShowShareFlow] = useState(false);
  const [visibleCount, setVisibleCount] = useState(20);

  const loadMore = useCallback(() => {
    setVisibleCount(prev => prev + 20);
  }, []);

  const filtered = useMemo(() => {
    let tasks = CONSUMER_TASK_LIBRARY;
    if (activeCategory) tasks = tasks.filter(t => t.category === activeCategory);
    if (search.trim()) {
      const q = search.toLowerCase();
      tasks = tasks.filter(t =>
        t.label.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.prompt.toLowerCase().includes(q) ||
        (t.description || "").toLowerCase().includes(q)
      );
    }
    return tasks;
  }, [search, activeCategory]);

  const visibleFiltered = useMemo(() => {
    return filtered.slice(0, visibleCount);
  }, [filtered, visibleCount]);

  // Reset visible count when search/category changes
  useEffect(() => { setVisibleCount(20); }, [search, activeCategory]);

  const grouped = useMemo(() => {
    if (activeCategory || search.trim()) return null;
    const map = new Map<string, ConsumerTask[]>();
    for (const t of filtered) {
      const arr = map.get(t.category) || [];
      arr.push(t);
      map.set(t.category, arr);
    }
    return map;
  }, [filtered, activeCategory, search]);

  // ── Task Detail / Explainer View ──
  if (selectedTask) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-6"
      >
        <Button variant="ghost" size="sm" className="text-xs text-muted-foreground" onClick={() => { setSelectedTask(null); setShowShareFlow(false); }}>
          <ArrowLeft className="h-3.5 w-3.5 mr-1" /> Back to library
        </Button>

        {/* Agent card */}
        <div className="rounded-2xl border border-border bg-gradient-to-br from-primary/5 to-accent/5 overflow-hidden">
          {/* Header */}
          <div className="p-6 pb-4">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0">
                <selectedTask.icon className="w-7 h-7 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <h2 className="text-xl font-bold text-foreground">{selectedTask.label}</h2>
                  {selectedTask.popular && (
                    <Badge variant="secondary" className="text-[10px]">
                      <Star className="w-2.5 h-2.5 mr-0.5 fill-primary/50 text-primary" /> Popular
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-[10px] text-muted-foreground">
                    {selectedTask.category}
                  </Badge>
                  <PowerUpBadges powerUps={selectedTask.powerUps} />
                </div>
              </div>
            </div>
          </div>

          {/* Explainer paragraph */}
          <div className="px-6 pb-4">
            <p className="text-sm text-foreground/80 leading-relaxed">
              {selectedTask.description || selectedTask.prompt}
            </p>
          </div>

          {/* What this agent can do */}
          {selectedTask.capabilities && selectedTask.capabilities.length > 0 && (
            <div className="px-6 pb-5">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                What this agent can do
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {selectedTask.capabilities.map((cap, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs text-foreground/70">
                    <ChevronRight className="w-3 h-3 text-primary mt-0.5 shrink-0" />
                    <span>{cap}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Power-up channels */}
          {selectedTask.powerUps && selectedTask.powerUps.length > 0 && (
            <div className="px-6 pb-5">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                Power-up channels
              </h3>
              <div className="space-y-2">
                {selectedTask.powerUps.includes("email") && (
                  <div className="flex items-center gap-2 text-xs text-foreground/70 rounded-lg bg-blue-500/5 border border-blue-500/10 p-2">
                    <MailPlus className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                    <span><strong className="text-foreground">Email</strong> — This agent can send emails on your behalf</span>
                  </div>
                )}
                {selectedTask.powerUps.includes("sms") && (
                  <div className="flex items-center gap-2 text-xs text-foreground/70 rounded-lg bg-green-500/5 border border-green-500/10 p-2">
                    <Smartphone className="w-3.5 h-3.5 text-green-500 shrink-0" />
                    <span><strong className="text-foreground">SMS</strong> — Text your agent to give instructions or get updates</span>
                  </div>
                )}
                {selectedTask.powerUps.includes("voice") && (
                  <div className="flex items-center gap-2 text-xs text-foreground/70 rounded-lg bg-purple-500/5 border border-purple-500/10 p-2">
                    <PhoneCall className="w-3.5 h-3.5 text-purple-500 shrink-0" />
                    <span><strong className="text-foreground">Voice</strong> — Call your agent and speak your instructions</span>
                  </div>
                )}
                {selectedTask.powerUps.includes("app") && (
                  <div className="flex items-center gap-2 text-xs text-foreground/70 rounded-lg bg-orange-500/5 border border-orange-500/10 p-2">
                    <Calculator className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                    <span><strong className="text-foreground">Instant App</strong> — Creates a working mini-app you can use and share</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Customization note */}
          <div className="px-6 pb-5">
            <div className="rounded-xl bg-muted/50 border border-border p-3">
              <div className="flex items-start gap-2">
                <Wand2 className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                <p className="text-xs text-muted-foreground leading-relaxed">
                  <strong className="text-foreground">Everything is customizable.</strong>{" "}
                  Once you activate this agent, you co-create the result together. Change the design, 
                  add sections, tweak the copy — the agent adapts to what you want.
                </p>
              </div>
            </div>
          </div>

          {/* Activate button */}
          <div className="px-6 pb-6">
            <Button
              size="lg"
              className="w-full gap-2 h-12 text-sm font-semibold"
              onClick={() => {
                onSelectTask(selectedTask.prompt);
                setSelectedTask(null);
              }}
            >
              <Bot className="w-4.5 h-4.5" />
              Activate Agent
              <ArrowRight className="w-4 h-4 ml-1" />
            </Button>
            <p className="text-[10px] text-muted-foreground text-center mt-2">
              You'll co-create the result with AI — answer a few questions, preview, then launch.
            </p>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {activeCategory && (
            <Button variant="ghost" size="sm" className="h-7 px-2" onClick={() => setActiveCategory(null)}>
              <ArrowLeft className="h-3.5 w-3.5" />
            </Button>
          )}
          <h2 className="text-xl font-bold text-foreground">
            {activeCategory || "Task Library"}
          </h2>
          <Badge variant="secondary" className="text-xs">
            {filtered.length} tasks
          </Badge>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search tasks... e.g. 'birthday', 'budget', 'calculator'"
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="pl-9 h-10"
        />
        {search && (
          <Button variant="ghost" size="sm" className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 p-0" onClick={() => setSearch("")}>
            <X className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>

      {/* Category pills */}
      {!activeCategory && !search.trim() && (
        <div className="flex flex-wrap gap-2">
          {ALL_CATEGORIES.map(cat => {
            const count = CONSUMER_TASK_LIBRARY.filter(t => t.category === cat).length;
            return (
              <Button
                key={cat}
                variant="outline"
                size="sm"
                className="text-xs gap-1.5 hover:border-primary/40 hover:bg-primary/5"
                onClick={() => setActiveCategory(cat)}
              >
                {cat}
                <Badge variant="secondary" className="text-[10px] px-1.5 py-0 ml-0.5">{count}</Badge>
              </Button>
            );
          })}
        </div>
      )}

      {/* Task grid — progressive loading for performance */}
      <ScrollArea className="max-h-[60vh]">
        {grouped ? (
          <div className="space-y-8">
            {Array.from(grouped.entries()).map(([category, tasks], catIndex) => (
              <div key={category}>
                <motion.section
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-semibold text-foreground">{category}</h3>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-xs text-muted-foreground h-6"
                      onClick={() => setActiveCategory(category)}
                    >
                      See all {tasks.length} <ArrowRight className="w-3 h-3 ml-1" />
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                    {tasks.slice(0, 4).map(task => (
                      <TaskCard key={task.label} task={task} onClick={() => setSelectedTask(task)} />
                    ))}
                  </div>
                </motion.section>

                {/* Superpower discovery card — inserted between categories */}
                {SUPERPOWER_CARDS.filter(s => s.afterCategoryIndex === catIndex).map(card => (
                  <SuperpowerBanner key={card.id} card={card} onAction={onSelectTask} />
                ))}
              </div>
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              <AnimatePresence>
                {visibleFiltered.map(task => (
                  <motion.div
                    key={task.label}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    layout
                  >
                    <TaskCard task={task} onClick={() => setSelectedTask(task)} />
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
            {visibleCount < filtered.length && (
              <div className="flex justify-center mt-4">
                <Button variant="outline" size="sm" className="text-xs gap-1.5" onClick={loadMore}>
                  Show more ({filtered.length - visibleCount} remaining)
                  <ArrowRight className="w-3 h-3" />
                </Button>
              </div>
            )}
          </>
        )}

        {/* Empty state + Create your own */}
        {filtered.length === 0 && (
          <div className="text-center py-12">
            <Search className="h-8 w-8 mx-auto mb-3 text-muted-foreground opacity-40" />
            <p className="text-sm text-muted-foreground">No tasks match "{search}"</p>
            <p className="text-xs text-muted-foreground mt-1 mb-4">Try different keywords or browse categories</p>
            <Button
              variant="default"
              size="sm"
              className="gap-2"
              onClick={() => onSelectTask(`Help me with: ${search}`)}
            >
              <Plus className="w-3.5 h-3.5" />
              Create a custom task for "{search}"
            </Button>
          </div>
        )}

        {/* "Create your own" CTA — always visible at bottom */}
        {filtered.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="mt-8 pt-6 border-t border-border"
          >
            <div className="text-center">
              <div className="inline-flex items-center gap-2 rounded-full bg-muted/50 border border-border px-4 py-2 mb-3">
                <Sparkles className="w-4 h-4 text-primary" />
                <span className="text-sm text-foreground font-medium">Not seeing what you need?</span>
              </div>
              <p className="text-xs text-muted-foreground mb-3">
                Describe what you're trying to do and Glass will create a custom agent for you.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-2 border-primary/30 hover:bg-primary/5"
                  onClick={() => onSelectTask("I want to create a custom task. Here's what I need help with:")}
                >
                  <Plus className="w-3.5 h-3.5" />
                  Create Your Own Task
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="gap-2 text-xs text-muted-foreground"
                  onClick={() => onSelectTask("I built a custom agent and I want to share it with the Glass community. Help me publish it.")}
                >
                  <Share2 className="w-3.5 h-3.5" />
                  Share one you've built
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </ScrollArea>
    </div>
  );
}

// ── Superpower Discovery Banner ──

function SuperpowerBanner({ card, onAction }: { card: SuperpowerCard; onAction: (prompt: string) => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className={`my-6 rounded-2xl border bg-gradient-to-r ${card.accentColor} p-4 sm:p-5`}
    >
      <div className="flex items-start gap-4">
        <div className="w-10 h-10 rounded-xl bg-background/80 border border-border flex items-center justify-center shrink-0">
          <card.icon className="w-5 h-5 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <h4 className="text-sm font-bold text-foreground">{card.title}</h4>
            <Badge variant="secondary" className="text-[9px] px-1.5 py-0">
              <Zap className="w-2 h-2 mr-0.5" /> Power-Up
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground mb-2">{card.subtitle}</p>
          <p className="text-xs text-foreground/70 leading-relaxed mb-3">{card.description}</p>
          <Button
            size="sm"
            variant="outline"
            className="text-xs h-7 gap-1.5 bg-background/50 hover:bg-background"
            onClick={() => onAction(card.ctaPrompt)}
          >
            {card.cta}
            <ArrowRight className="w-3 h-3" />
          </Button>
        </div>
      </div>
    </motion.div>
  );
}

// ── Task Card ──

function TaskCard({ task, onClick }: { task: ConsumerTask; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex flex-col items-center gap-2 p-3 rounded-xl border border-border bg-card hover:bg-secondary/50 hover:border-primary/20 transition-all group text-center relative"
    >
      {task.popular && (
        <div className="absolute top-1.5 right-1.5">
          <Star className="h-3 w-3 text-primary fill-primary/30" />
        </div>
      )}
      <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
        <task.icon className="w-4.5 h-4.5 text-primary" />
      </div>
      <span className="text-xs text-muted-foreground group-hover:text-foreground transition-colors leading-tight">
        {task.label}
      </span>
      {task.powerUps && task.powerUps.length > 0 && (
        <div className="flex gap-0.5 mt-0.5">
          {task.powerUps.slice(0, 3).map(p => {
            const meta = POWER_UP_META[p];
            if (!meta) return null;
            return <meta.icon key={p} className="w-2.5 h-2.5 text-muted-foreground/50" />;
          })}
        </div>
      )}
    </button>
  );
}
