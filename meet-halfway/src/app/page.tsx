import { ArrowRight, Scale, Route, Users } from "lucide-react";
import Link from "next/link";
import { Logo, LogoMark } from "@/components/Logo";

const steps = [
  { icon: Users, title: "Add everyone", text: "Up to eight people. Each enters a starting point and how they travel: drive, transit, walk or cycle." },
  { icon: Route, title: "Real travel times", text: "We compare actual route times to real venues, not the straight-line midpoint." },
  { icon: Scale, title: "Fair for the group", text: "Places are ranked so nobody travels much longer than anyone else, with average time shown too." },
];

export default function Home() {
  return (
    <main className="flex flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-4">
        <Logo />
        <Link href="/plan" className="text-sm font-medium text-[var(--brand)]">
          Open planner
        </Link>
      </header>

      <section className="mx-auto flex w-full max-w-5xl flex-col items-center px-5 pb-10 pt-8 text-center sm:pt-16">
        <LogoMark size={88} className="mb-6 drop-shadow-md" />
        <h1 className="max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl">Find a meeting place that is fair for everyone.</h1>
        <p className="mt-4 max-w-xl text-base text-[var(--muted)] sm:text-lg">
          Meet Halfway compares real travel times for friends, family and colleagues in different places, then suggests cafés, restaurants, parks and more where the journey is balanced. Works worldwide.
        </p>
        <Link href="/plan" className="btn-primary mt-8 h-14 px-8 text-base">
          Start Meeting <ArrowRight size={18} />
        </Link>
        <p className="mt-3 text-xs text-[var(--muted)]">No account needed. No location tracking. You type in where everyone starts.</p>
      </section>

      <section className="mx-auto grid w-full max-w-5xl gap-4 px-5 pb-16 sm:grid-cols-3">
        {steps.map((s) => (
          <div key={s.title} className="rounded-2xl border border-[var(--line)] bg-white p-5 shadow-sm">
            <s.icon size={22} className="text-[var(--brand)]" />
            <h2 className="mt-3 font-semibold">{s.title}</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">{s.text}</p>
          </div>
        ))}
      </section>

      <footer className="mt-auto border-t border-[var(--line)] py-6 text-center text-xs text-[var(--muted)]">
        Travel times and places come from the routing and place-search provider. Estimates can differ from real conditions.
      </footer>
    </main>
  );
}
