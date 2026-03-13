import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search, ArrowRight, ArrowLeft, X, Zap, Star, Clock,
  PartyPopper, Baby, Heart, Cake, GraduationCap, Church,
  Users, Trophy, Flower2, Megaphone, Camera, Globe,
  CalendarDays, Utensils, Shirt, Music, Tent, Palette,
  FileText, DollarSign, Car, Home, Stethoscope, BookOpen,
  ShoppingCart, Plane, Phone, MessageCircle, Gift, Mail,
  Dog, TreePine, Dumbbell, Sparkles, Share2, Rocket
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";

export interface ConsumerTask {
  icon: React.ElementType;
  label: string;
  prompt: string;
  category: string;
  subcategory?: string;
  popular?: boolean;
}

// ────────────────────────────────────
// The deep consumer task library
// Organized: ~15 categories × 5-10 variants ≈ 120+ tasks
// Internally many share the same blueprint; labels differ.
// ────────────────────────────────────

export const CONSUMER_TASK_LIBRARY: ConsumerTask[] = [
  // ── Announcements ──
  { icon: Baby, label: "Baby Announcement", prompt: "Create a beautiful baby announcement page I can share with family and friends", category: "Announcements", popular: true },
  { icon: Heart, label: "Engagement Announcement", prompt: "Create an engagement announcement page with our story and photos", category: "Announcements" },
  { icon: Church, label: "Wedding Announcement", prompt: "Create a wedding announcement page with date, venue, and RSVP", category: "Announcements", popular: true },
  { icon: GraduationCap, label: "Graduation Announcement", prompt: "Create a graduation announcement page to celebrate this milestone", category: "Announcements" },
  { icon: Flower2, label: "Memorial / In Memoriam", prompt: "Create a memorial page to honor someone's life and share memories", category: "Announcements", popular: true },
  { icon: Trophy, label: "Retirement Announcement", prompt: "Create a retirement celebration page with career highlights and well-wishes", category: "Announcements" },
  { icon: Megaphone, label: "We Moved!", prompt: "Create a 'we moved' announcement with our new address and housewarming details", category: "Announcements" },
  { icon: Dog, label: "New Pet Announcement", prompt: "Create a fun new pet announcement page with photos", category: "Announcements" },
  { icon: Sparkles, label: "Gender Reveal", prompt: "Create a gender reveal page for friends and family", category: "Announcements" },

  // ── Events & RSVPs ──
  { icon: PartyPopper, label: "Birthday Party", prompt: "Create a birthday party invitation with RSVP tracking", category: "Events & RSVPs", popular: true },
  { icon: Cake, label: "Kids' Birthday Party", prompt: "Create a fun kids' birthday party page with themes and RSVP", category: "Events & RSVPs", popular: true },
  { icon: Users, label: "Family Reunion", prompt: "Create a family reunion page with schedule, location, and who's coming", category: "Events & RSVPs", popular: true },
  { icon: Utensils, label: "Dinner Party", prompt: "Create a dinner party invitation with menu and RSVP", category: "Events & RSVPs" },
  { icon: PartyPopper, label: "Holiday Party", prompt: "Create a holiday party invitation page with details and RSVP", category: "Events & RSVPs" },
  { icon: Music, label: "Concert / Music Event", prompt: "Create an event page for a concert or music gathering", category: "Events & RSVPs" },
  { icon: Tent, label: "Camping / Outdoor Trip", prompt: "Create a group camping trip page with packing list and sign-up", category: "Events & RSVPs" },
  { icon: Trophy, label: "Watch Party", prompt: "Create a game day watch party page with food sign-ups and RSVP", category: "Events & RSVPs" },
  { icon: Church, label: "Religious Celebration", prompt: "Create an event page for a baptism, bar mitzvah, or other celebration", category: "Events & RSVPs" },
  { icon: GraduationCap, label: "Graduation Party", prompt: "Create a graduation party page with photos and RSVP", category: "Events & RSVPs" },

  // ── Teams & Groups ──
  { icon: Trophy, label: "Sports Team Roster", prompt: "Create a team roster page with player info and contact details", category: "Teams & Groups", popular: true },
  { icon: Utensils, label: "Snack Sign-Up", prompt: "Create a snack/food sign-up sheet for team games or events", category: "Teams & Groups", popular: true },
  { icon: CalendarDays, label: "Practice Schedule", prompt: "Create a team practice schedule page parents can check", category: "Teams & Groups" },
  { icon: Car, label: "Carpool Coordinator", prompt: "Create a carpool sign-up page for team events or school", category: "Teams & Groups" },
  { icon: Users, label: "Club or Group Page", prompt: "Create a page for a club, hobby group, or community organization", category: "Teams & Groups" },
  { icon: DollarSign, label: "Team Fundraiser", prompt: "Create a fundraiser page with goal tracker and how to contribute", category: "Teams & Groups" },
  { icon: Shirt, label: "Uniform / Merch Order", prompt: "Create a team uniform or merch order page with sizes and payment", category: "Teams & Groups" },

  // ── Photo & Memory Sharing ──
  { icon: Camera, label: "Photo Album", prompt: "Create a shared photo album page for an event or trip", category: "Photo & Memories", popular: true },
  { icon: Camera, label: "Vacation Photos", prompt: "Create a vacation photo gallery to share with friends and family", category: "Photo & Memories" },
  { icon: Baby, label: "Baby's First Year", prompt: "Create a milestone photo gallery for baby's first year", category: "Photo & Memories" },
  { icon: Heart, label: "Bridal Gallery", prompt: "Create a bridal or wedding photo gallery page", category: "Photo & Memories", popular: true },
  { icon: Palette, label: "Art Portfolio", prompt: "Create a simple portfolio page to showcase artwork or crafts", category: "Photo & Memories" },
  { icon: Camera, label: "Pet Gallery", prompt: "Create a fun photo gallery page for your pet", category: "Photo & Memories" },

  // ── Planning & Organizing ──
  { icon: Plane, label: "Trip Planner", prompt: "Help me plan an upcoming trip with itinerary and packing list", category: "Plan & Organize", popular: true },
  { icon: CalendarDays, label: "Family Calendar", prompt: "Set up a shared family calendar with birthday tracking", category: "Plan & Organize", popular: true },
  { icon: ShoppingCart, label: "Grocery List", prompt: "Help me create a grocery list for the week", category: "Plan & Organize" },
  { icon: Utensils, label: "Meal Planner", prompt: "Help me plan meals for the week with a shopping list", category: "Plan & Organize" },
  { icon: Home, label: "Home Project Tracker", prompt: "Help me plan and track a home improvement project", category: "Plan & Organize" },
  { icon: CalendarDays, label: "Weekly Planner", prompt: "Help me plan my week with priorities and time blocks", category: "Plan & Organize" },
  { icon: FileText, label: "Packing List", prompt: "Create a smart packing list for my upcoming trip", category: "Plan & Organize" },
  { icon: TreePine, label: "Holiday Gift List", prompt: "Help me organize my holiday gift list with budget tracking", category: "Plan & Organize" },

  // ── Money & Deals ──
  { icon: DollarSign, label: "Budget Tracker", prompt: "Help me set up a simple budget tracker for the month", category: "Money & Deals", popular: true },
  { icon: ShoppingCart, label: "Find a Better Deal", prompt: "Help me find a better price on something I'm buying", category: "Money & Deals" },
  { icon: FileText, label: "Bill Reminder", prompt: "Set up bill reminders so I never miss a payment", category: "Money & Deals" },
  { icon: DollarSign, label: "Subscription Audit", prompt: "Help me audit my subscriptions and find ones to cancel", category: "Money & Deals" },
  { icon: Car, label: "Insurance Comparison", prompt: "Help me compare insurance quotes for the best deal", category: "Money & Deals" },
  { icon: DollarSign, label: "Savings Goal", prompt: "Help me set up and track a savings goal", category: "Money & Deals" },

  // ── Health & Wellness ──
  { icon: Stethoscope, label: "Doctor Visit Prep", prompt: "Help me prepare questions for my doctor appointment", category: "Health & Wellness", popular: true },
  { icon: Dumbbell, label: "Fitness Plan", prompt: "Help me create a simple weekly fitness routine", category: "Health & Wellness" },
  { icon: Utensils, label: "Healthy Eating Plan", prompt: "Help me plan healthier meals this week", category: "Health & Wellness" },
  { icon: FileText, label: "Medication Tracker", prompt: "Help me set up medication reminders and tracking", category: "Health & Wellness" },
  { icon: Stethoscope, label: "Symptom Journal", prompt: "Help me track symptoms to discuss with my doctor", category: "Health & Wellness" },

  // ── Stay in Touch ──
  { icon: Heart, label: "Remember Birthdays", prompt: "Help me track important dates for friends and family", category: "Stay in Touch", popular: true },
  { icon: MessageCircle, label: "Draft a Thoughtful Message", prompt: "Help me write a message to someone I care about", category: "Stay in Touch" },
  { icon: Gift, label: "Find the Perfect Gift", prompt: "Help me find a gift for someone special", category: "Stay in Touch" },
  { icon: Phone, label: "Catch Up Call Reminder", prompt: "Glass, remind me to call people I haven't talked to in a while", category: "Stay in Touch" },
  { icon: Mail, label: "Thank You Notes", prompt: "Help me write thank you notes for recent gifts or kindnesses", category: "Stay in Touch" },
  { icon: Heart, label: "Anniversary Planner", prompt: "Help me plan something special for an anniversary", category: "Stay in Touch" },

  // ── Learning & Research ──
  { icon: BookOpen, label: "Research a Topic", prompt: "Help me research a topic I'm curious about", category: "Learn & Research", popular: true },
  { icon: BookOpen, label: "School Finder", prompt: "Help me research and compare schools in my area", category: "Learn & Research" },
  { icon: ShoppingCart, label: "Product Comparison", prompt: "Help me compare products before I buy", category: "Learn & Research" },
  { icon: Home, label: "Neighborhood Research", prompt: "Help me research a neighborhood I'm thinking about moving to", category: "Learn & Research" },
  { icon: BookOpen, label: "Book Recommendations", prompt: "Help me find books I'd enjoy based on what I've liked", category: "Learn & Research" },
  { icon: Car, label: "Car Research", prompt: "Help me research and compare cars I'm considering", category: "Learn & Research" },

  // ── Create & Share ──
  { icon: Share2, label: "Share a Link Page", prompt: "Create a simple shareable page with links and info", category: "Create & Share", popular: true },
  { icon: Globe, label: "Personal Landing Page", prompt: "Create a simple personal landing page with my bio and links", category: "Create & Share" },
  { icon: FileText, label: "Resume / CV Page", prompt: "Create a simple online resume page I can share", category: "Create & Share" },
  { icon: Rocket, label: "Side Project Page", prompt: "Create a page to showcase a side project or idea", category: "Create & Share" },
  { icon: Palette, label: "Portfolio Page", prompt: "Create a simple portfolio to showcase my work", category: "Create & Share" },

  // ── Life Admin ──
  { icon: Home, label: "Handle a Bill", prompt: "Help me manage a bill or subscription renewal", category: "Life Admin" },
  { icon: Car, label: "Book a Service", prompt: "Help me schedule a car service or repair appointment", category: "Life Admin" },
  { icon: FileText, label: "Organize Documents", prompt: "Help me organize important documents and know where everything is", category: "Life Admin" },
  { icon: Star, label: "Set a Personal Goal", prompt: "Help me define and track a personal goal", category: "Life Admin" },
  { icon: Mail, label: "Catch Up on Messages", prompt: "Help me draft replies to people waiting on me", category: "Life Admin" },
];

// Extract unique categories
const ALL_CATEGORIES = Array.from(new Set(CONSUMER_TASK_LIBRARY.map(t => t.category)));

interface ConsumerTaskLibraryProps {
  onSelectTask: (prompt: string) => void;
}

export default function ConsumerTaskLibrary({ onSelectTask }: ConsumerTaskLibraryProps) {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const filtered = useMemo(() => {
    let tasks = CONSUMER_TASK_LIBRARY;
    if (activeCategory) tasks = tasks.filter(t => t.category === activeCategory);
    if (search.trim()) {
      const q = search.toLowerCase();
      tasks = tasks.filter(t =>
        t.label.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.prompt.toLowerCase().includes(q)
      );
    }
    return tasks;
  }, [search, activeCategory]);

  const grouped = useMemo(() => {
    if (activeCategory || search.trim()) return null; // flat view when filtered
    const map = new Map<string, ConsumerTask[]>();
    for (const t of filtered) {
      const arr = map.get(t.category) || [];
      arr.push(t);
      map.set(t.category, arr);
    }
    return map;
  }, [filtered, activeCategory, search]);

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
          placeholder="Search tasks... e.g. 'birthday', 'budget', 'photos'"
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

      {/* Category pills (when no category active) */}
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

      {/* Grouped view */}
      <ScrollArea className="max-h-[60vh]">
        {grouped ? (
          <div className="space-y-8">
            {Array.from(grouped.entries()).map(([category, tasks]) => (
              <motion.section
                key={category}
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
                    <TaskCard key={task.label} task={task} onClick={() => onSelectTask(task.prompt)} />
                  ))}
                </div>
              </motion.section>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
            <AnimatePresence>
              {filtered.map(task => (
                <motion.div
                  key={task.label}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  layout
                >
                  <TaskCard task={task} onClick={() => onSelectTask(task.prompt)} />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}

        {filtered.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <Search className="h-8 w-8 mx-auto mb-3 opacity-40" />
            <p className="text-sm">No tasks match "{search}"</p>
            <p className="text-xs mt-1">Try different keywords or browse categories</p>
          </div>
        )}
      </ScrollArea>
    </div>
  );
}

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
    </button>
  );
}
