import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { Loader2, Mail, Lock, User } from "lucide-react";

export const Route = createFileRoute("/auth")({
  component: AuthPage,
});

function AuthPage() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!authLoading && user) navigate({ to: "/dashboard" });
  }, [user, authLoading, navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { display_name: name || email.split("@")[0] },
          },
        });
        if (error) throw error;
        toast.success("Welcome to Snow Forex Trading");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success("Welcome back");
      }
      navigate({ to: "/dashboard" });
    } catch (err: any) {
      toast.error(err.message ?? "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-between p-12 relative overflow-hidden">
        <div className="absolute inset-0 -z-10">
          <div className="absolute -top-40 -left-40 size-[600px] rounded-full bg-primary/10 blur-3xl" />
          <div className="absolute -bottom-40 -right-40 size-[500px] rounded-full bg-primary/5 blur-3xl" />
        </div>
        <Link to="/" className="flex items-center gap-2 w-fit">
          <div className="size-9 rounded-md glass-gold grid place-items-center text-gold font-bold">❄</div>
          <span className="font-semibold tracking-tight">SNOW</span>
        </Link>
        <div className="space-y-4">
          <h2 className="text-4xl font-bold tracking-tight leading-tight">
            "The market rewards the <span className="gold-gradient">disciplined mind.</span>"
          </h2>
          <p className="text-muted-foreground max-w-md">
            Join thousands of traders building consistency through structured journaling.
          </p>
        </div>
        <div className="text-xs text-muted-foreground">© Snow Forex Trading</div>
      </div>

      <div className="flex items-center justify-center p-6 md:p-12">
        <div className="w-full max-w-md animate-slide-up">
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="size-9 rounded-md glass-gold grid place-items-center text-gold font-bold">❄</div>
            <span className="font-semibold tracking-tight">SNOW</span>
          </div>

          <h1 className="text-3xl font-bold tracking-tight">
            {mode === "signin" ? "Welcome back" : "Create your account"}
          </h1>
          <p className="text-sm text-muted-foreground mt-2">
            {mode === "signin" ? "Sign in to access your trading journal." : "Start journaling like a pro."}
          </p>

          <form onSubmit={submit} className="mt-8 space-y-4">
            {mode === "signup" && (
              <Field icon={User} placeholder="Display name" value={name} onValueChange={setName} />
            )}
            <Field icon={Mail} type="email" placeholder="Email" value={email} onValueChange={setEmail} required />
            <Field icon={Lock} type="password" placeholder="Password" value={password} onValueChange={setPassword} required minLength={6} />

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-primary text-primary-foreground font-medium gold-glow hover:opacity-95 disabled:opacity-50"
            >
              {loading && <Loader2 className="size-4 animate-spin" />}
              {mode === "signin" ? "Sign in" : "Create account"}
            </button>
          </form>

          <p className="text-sm text-muted-foreground text-center mt-6">
            {mode === "signin" ? "New here? " : "Already have an account? "}
            <button
              onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
              className="text-gold hover:underline font-medium"
            >
              {mode === "signin" ? "Create account" : "Sign in"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

type FieldProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange"> & {
  icon: any;
  value: string;
  onValueChange: (v: string) => void;
};
function Field({ icon: Icon, onValueChange, value, ...rest }: FieldProps) {
  return (
    <div className="relative">
      <Icon className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
      <input
        {...rest}
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
        className="w-full pl-10 pr-3 py-3 rounded-xl glass focus:outline-none focus:ring-1 focus:ring-primary/60 bg-transparent placeholder:text-muted-foreground/70"
      />
    </div>
  );
}
