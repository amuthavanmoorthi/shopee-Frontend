import { Link } from "react-router-dom";
import { ArrowRight, Box, ShieldCheck, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";
export function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-5">
        <Link to="/" className="flex items-center gap-2 font-semibold">
          <Box className="text-primary" />
          Hive Capital
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button variant="outline" asChild>
            <Link to="/login">Sign in</Link>
          </Button>
          <Button asChild>
            <Link to="/register">Join the team</Link>
          </Button>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 pb-12">
        <section
          aria-labelledby="careers-title"
          className="overflow-hidden rounded-3xl border bg-card shadow-sm"
        >
          <img
            src="/images/shopee-careers.png"
            alt="Build your career with Shopee Logistics and Hive Capital in Taiwan. Local and international talent welcome."
            fetchPriority="high"
            className="h-auto w-full"
          />
          <div className="flex flex-wrap items-center justify-between gap-5 p-6 md:p-8">
            <div>
              <h1
                id="careers-title"
                className="text-2xl font-semibold md:text-3xl"
              >
                Your next opportunity in Taiwan
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Create your worker profile, submit your documents, and explore
                published warehouse shifts.
              </p>
            </div>
            <Button size="default" asChild>
              <Link to="/register">
                Explore opportunities <ArrowRight size={16} />
              </Link>
            </Button>
          </div>
        </section>
        <section
          className="mt-6 grid gap-4 md:grid-cols-3"
          aria-label="Getting started"
        >
          {[
            {
              icon: Box,
              title: "Create your profile",
              text: "Register with your email and password.",
            },
            {
              icon: ShieldCheck,
              title: "Submit your documents",
              text: "Upload your ARC and work permit for review.",
            },
            {
              icon: CalendarDays,
              title: "Choose your shifts",
              text: "Find a suitable warehouse and register when eligible.",
            },
          ].map(({ icon: Icon, title, text }) => (
            <article key={title} className="rounded-2xl border bg-card p-5">
              <Icon className="mb-3 text-primary" />
              <h2 className="font-semibold">{title}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{text}</p>
            </article>
          ))}
        </section>
      </main>
    </div>
  );
}
