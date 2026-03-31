import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Mic, MicOff, Send, Loader2 } from "lucide-react";

interface GoalInputProps {
  onSubmit: (goal: string) => void;
  isLoading: boolean;
}

const GoalInput = ({ onSubmit, isLoading }: GoalInputProps) => {
  const [goal, setGoal] = useState("");
  const [isListening, setIsListening] = useState(false);

  const handleVoiceInput = useCallback(() => {
    if (!("webkitSpeechRecognition" in window) && !("SpeechRecognition" in window)) {
      alert("Voice input is not supported in this browser.");
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => setIsListening(false);

    recognition.onresult = (event: any) => {
      const transcript = Array.from(event.results)
        .map((result: any) => result[0].transcript)
        .join("");
      setGoal(transcript);
    };

    if (isListening) {
      recognition.stop();
    } else {
      recognition.start();
    }
  }, [isListening]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (goal.trim() && !isLoading) {
      onSubmit(goal.trim());
    }
  };

  return (
    <form onSubmit={handleSubmit} className="relative">
      <div className="flex items-center gap-2 p-2 rounded-xl border border-border bg-card focus-within:border-primary/50 transition-colors">
        <button
          type="button"
          onClick={handleVoiceInput}
          className={`p-2 rounded-lg transition-colors ${
            isListening
              ? "bg-destructive/20 text-destructive"
              : "hover:bg-secondary text-muted-foreground hover:text-foreground"
          }`}
        >
          {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        </button>

        <input
          type="text"
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
          placeholder="What do you want to do? e.g. 'Change my profile picture'"
          className="flex-1 bg-transparent border-none outline-none text-sm text-foreground placeholder:text-muted-foreground"
          disabled={isLoading}
        />

        <button
          type="submit"
          disabled={!goal.trim() || isLoading}
          className="p-2 rounded-lg bg-primary text-primary-foreground disabled:opacity-50 hover:scale-105 transition-transform"
        >
          {isLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
        </button>
      </div>

      <AnimatePresence>
        {isListening && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            className="absolute -top-8 left-0 right-0 text-center"
          >
            <span className="text-xs text-destructive font-medium flex items-center justify-center gap-1">
              <span className="w-2 h-2 rounded-full bg-destructive animate-pulse" />
              Listening...
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </form>
  );
};

export default GoalInput;
