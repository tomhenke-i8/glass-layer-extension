import { motion } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";
import { useNavigate } from "react-router-dom";

const CTA = () => {
  const navigate = useNavigate();

  return (
    <section className="py-32 relative">
      <div className="absolute inset-0">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-primary/5 blur-[150px]" />
      </div>
      <div className="container mx-auto px-6 relative z-10 text-center">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <Sparkles className="w-8 h-8 text-primary mx-auto mb-6" />
          <h2 className="text-4xl md:text-6xl font-bold mb-6">
            Ready to navigate
            <br />
            <span className="text-primary">smarter?</span>
          </h2>
          <p className="text-muted-foreground text-lg max-w-lg mx-auto mb-10">
            Join thousands of users turning every website into a guided experience.
          </p>
          <button
            onClick={() => navigate('/download')}
            className="group px-10 py-4 rounded-lg bg-primary text-primary-foreground font-semibold text-lg hover:scale-105 transition-transform inline-flex items-center gap-2"
          >
            Install UniCoach
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </button>
        </motion.div>
      </div>
    </section>
  );
};

export default CTA;
