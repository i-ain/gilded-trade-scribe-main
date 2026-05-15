import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { ArrowRight, BarChart3, Brain, LineChart, Shield, Sparkles, TrendingUp } from "lucide-react";

export const Route = createFileRoute("/")({
  component: Landing,
});

function Landing() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (!loading && user) navigate({ to: "/dashboard" });
  }, [user, loading, navigate]);

  return (
    <div className="min-h-screen">
      <nav className="flex items-center justify-between px-6 md:px-12 py-6">
        <div className="flex items-center gap-2">
          <div className="size-8 rounded-md glass-gold grid place-items-center text-gold font-bold">❄</div>
          <span className="font-semibold tracking-tight">Snow Forex Trading</span>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/auth" className="text-sm text-muted-foreground hover:text-foreground">Sign in</Link>
          <Link to="/auth" className="text-sm font-medium px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:opacity-90">
            Get started
          </Link>
        </div>
      </nav>

      <section className="px-6 md:px-12 pt-12 pb-24 max-w-6xl mx-auto text-center animate-fade-in">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass text-xs text-muted-foreground mb-6">
          <Sparkles className="size-3 text-gold" /> Snow Forex Trading · Multi-account journal for serious traders
        </div>
        <h1 className="text-5xl md:text-7xl font-bold tracking-tight leading-[1.05]">
          Trade with <span className="gold-gradient">discipline.</span>
          <br />Journal with <span className="gold-gradient">precision.</span>
        </h1>
        <p className="mt-6 text-lg text-muted-foreground max-w-2xl mx-auto">
          The luxury forex journal that separates every trading account into its own portfolio.
          Track P&L, psychology, and growth across demo, live, and funded accounts.
        </p>
        <div className="mt-10 flex items-center justify-center gap-3">
          <Link to="/auth" className="group inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-primary text-primary-foreground font-medium gold-glow hover:opacity-95">
            Start journaling free <ArrowRight className="size-4 group-hover:translate-x-1 transition" />
          </Link>
        </div>

        <div className="mt-20 grid md:grid-cols-3 gap-4">
          {[
            { icon: TrendingUp, title: "Multi-Account Tracking", desc: "Manage demo, live and funded accounts separately." },
            { icon: Brain, title: "Psychology Tracker", desc: "Score fear, confidence and discipline daily." },
            { icon: BarChart3, title: "Deep Analytics", desc: "Heatmaps, win rate, and strategy performance." },
            { icon: LineChart, title: "Performance Calendar", desc: "Visualize wins and losses by day." },
            { icon: Shield, title: "Trading Rules", desc: "Define and enforce your edge." },
            { icon: Sparkles, title: "Streaks & Goals", desc: "Build the habits of a consistent trader." },
          ].map((f, i) => (
            <div key={i} className="glass rounded-2xl p-6 text-left hover-lift">
              <f.icon className="size-5 text-gold mb-3" />
              <div className="font-semibold">{f.title}</div>
              <div className="text-sm text-muted-foreground mt-1">{f.desc}</div>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-border/50 py-8 text-center text-xs text-muted-foreground">
        Snow Forex Trading · The market rewards the disciplined mind.
      </footer>
    </div>
  );
}
