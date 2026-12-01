import Link from "next/link";
import { WorkflowBlocks } from "@/components/blocks/WorkflowBlocks";
import { siteConfig } from "@/config/site";
import { largeTransactionMonitor } from "@/features/templates/large-transaction-monitor";
import { priorityTemplates } from "@/features/templates/priority-templates";

const navigation = [
  { label: "Home", href: "/" },
  { label: "App", href: "/app" },
  { label: "My Flows", href: "/flows" },
] as const;

const workflowSteps = [
  { title: "Choose a trigger", detail: "Pick the on-chain event that should start your flow." },
  { title: "Assemble your actions", detail: "Add blocks to check conditions, move tokens, or record an on-chain alert." },
  { title: "Activate with your wallet", detail: "Review the testnet transactions and any funding or permissions your flow needs." },
] as const;

const faq = [
  {
    question: "Do I need a wallet?",
    answer: "You can browse templates and build drafts without a wallet. Connect one to activate and manage flows on-chain.",
  },
  {
    question: "Can I use mainnet funds?",
    answer: "When currently runs on testnets only. Use testnet tokens for fees and for any actions that move tokens.",
  },
  {
    question: "What runs after I activate a flow?",
    answer: "Your flow can react to matching events while your browser is closed. Actions still depend on your conditions, funding, and permissions.",
  },
] as const;

export default function Home() {
  return (
    <>
      <header className="border-b border-foreground/10">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <span className="text-xl font-bold tracking-tight">when.</span>
          <nav aria-label="Primary">
            <ul className="flex items-center gap-4 text-sm sm:gap-8">
              {navigation.map(({ label, href }) => (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={href === "/" ? "page" : undefined}
                    className="rounded-sm py-2 text-foreground/75 hover:text-foreground aria-[current=page]:font-semibold aria-[current=page]:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-500"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-5 py-12 sm:px-8 sm:py-18 lg:py-24">
        <section aria-labelledby="landing-title" className="grid gap-10 lg:grid-cols-2 lg:items-start lg:gap-16">
          <div className="lg:pt-14">
            <h1 id="landing-title" className="max-w-[13ch] text-5xl leading-[0.98] font-semibold tracking-[-0.06em] sm:text-7xl">
              {siteConfig.tagline}
            </h1>
            <p className="mt-6 max-w-sm text-base leading-relaxed text-foreground/75 sm:text-lg">
              Build on-chain automations from blocks. Choose a trigger, add actions, and activate your flow on testnet.
            </p>
            <Link
              href="/app"
              className="mt-8 inline-flex min-h-11 items-center gap-3 rounded-lg bg-violet-700 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-500"
            >
              Open builder <span aria-hidden="true">→</span>
            </Link>
          </div>

          <section aria-labelledby="hero-preview-title" className="min-w-0 rounded-3xl border border-violet-500/20 bg-linear-to-b from-violet-500/10 to-violet-500/3 p-4 sm:p-6">
            <div className="mb-5">
              <h2 id="hero-preview-title" className="text-lg font-semibold tracking-tight">{largeTransactionMonitor.title}</h2>
              <p className="mt-1 text-sm leading-relaxed text-foreground/75">{largeTransactionMonitor.summary}</p>
            </div>
            <WorkflowBlocks mode="preview" draft={largeTransactionMonitor.draft} />
          </section>
        </section>

        <section aria-labelledby="how-it-works" className="mt-16 border-t border-foreground/10 pt-12 sm:mt-24 sm:pt-16">
          <h2 id="how-it-works" className="text-3xl font-semibold tracking-tight sm:text-4xl">How it works</h2>
          <ol className="mt-8 grid gap-6 sm:grid-cols-3">
            {workflowSteps.map(({ title, detail }, index) => (
              <li key={title} className="border-t border-foreground/15 pt-4">
                <span aria-hidden="true" className="font-mono text-sm text-violet-700 dark:text-violet-300">{index + 1}.</span>
                <h3 className="mt-2 text-lg font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-foreground/75">{detail}</p>
              </li>
            ))}
          </ol>
          <p className="mt-8 max-w-2xl text-sm leading-relaxed text-foreground/75">
            Once your flow is active, Reactive Omni reacts to matching events, checks your conditions, and requests on-chain actions even when your browser is closed.
          </p>
        </section>

        <section aria-labelledby="landing-templates" className="mt-16 border-t border-foreground/10 pt-12 sm:mt-24 sm:pt-16">
          <h2 id="landing-templates" className="text-3xl font-semibold tracking-tight sm:text-4xl">Start from a template</h2>
          <ul className="mt-8 grid gap-4 sm:grid-cols-3">
            {priorityTemplates.map(({ id, title, summary }) => (
              <li key={id} className="rounded-2xl border border-foreground/15 p-5">
                <h3 className="text-lg font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-foreground/75">{summary}</p>
              </li>
            ))}
          </ul>
          <Link
            href="/app#templates-title"
            className="mt-6 inline-flex min-h-11 items-center gap-3 rounded-lg border border-foreground/20 px-4 py-2 text-sm font-semibold hover:bg-foreground/5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-500"
          >
            Browse templates <span aria-hidden="true">→</span>
          </Link>
        </section>
        <section aria-labelledby="landing-faq" className="mt-16 border-t border-foreground/10 pt-12 sm:mt-24 sm:pt-16">
          <h2 id="landing-faq" className="text-3xl font-semibold tracking-tight sm:text-4xl">FAQ</h2>
          <div className="mt-6 max-w-2xl divide-y divide-foreground/10 border-y border-foreground/10">
            {faq.map(({ question, answer }) => (
              <details key={question}>
                <summary className="cursor-pointer rounded-sm px-1 py-4 font-medium marker:text-violet-600 dark:marker:text-violet-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500">
                  {question}
                </summary>
                <p className="px-1 pb-4 text-sm leading-relaxed text-foreground/75">{answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section aria-labelledby="build-your-flow" className="mt-16 rounded-3xl border border-violet-500/20 bg-violet-500/8 p-6 sm:mt-24 sm:p-10">
          <h2 id="build-your-flow" className="text-3xl font-semibold tracking-tight sm:text-4xl">Build your first flow</h2>
          <Link
            href="/app"
            className="mt-5 inline-flex min-h-11 items-center gap-3 rounded-lg bg-violet-700 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-500"
          >
            Open builder <span aria-hidden="true">→</span>
          </Link>
        </section>
      </main>
    </>
  );
}
