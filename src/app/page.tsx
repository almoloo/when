import Link from "next/link";
import { Activity, Repeat } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ActivationReviewPreview, AutomaticSavingsPreview, TriggerPickerPreview } from "@/components/landing/HowItWorksPreviews";
import { WorkflowBlocks } from "@/components/blocks/WorkflowBlocks";
import previewStyles from "@/components/landing/HowItWorksPreviews.module.css";
import { siteConfig } from "@/config/site";
import { largeTransactionMonitor } from "@/features/templates/large-transaction-monitor";
import { priorityTemplates } from "@/features/templates/priority-templates";

const workflowSteps = [
  { category: "THE TRIGGER", title: "Start with a when.", detail: "Choose an event or schedule that tells your flow when to begin." },
  { category: "THE FLOW", title: "Decide what happens.", detail: "Connect blocks to check conditions, work with values, and take action." },
  { category: "THE ACTIVATION", title: "Make it happen.", detail: "Connect your wallet, review funding and permissions, then activate on testnet." },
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
  const taglineParts = siteConfig.tagline.match(/^(When this) (happens,) (do that\.)$/);

  return (
    <>
      <main className="mx-auto w-full max-w-7xl px-4 pb-12 pt-8 sm:pb-18 md:px-6 md:pt-10 lg:pb-24 lg:pt-12">
        <section aria-labelledby="landing-title" className="grid gap-8 lg:grid-cols-[minmax(0,0.48fr)_minmax(0,0.52fr)] lg:items-center lg:gap-16">
          <div className="min-w-0">
            <p className="mb-5 text-xs font-semibold tracking-widest text-primary-hover">ON-CHAIN AUTOMATION / TESTNET</p>
            <h1 id="landing-title" className="text-[clamp(2.5rem,10vw,3rem)] leading-[1.08] font-bold tracking-[-0.06em] md:text-[3.5rem] lg:text-[clamp(3.75rem,5.3vw,4.75rem)] lg:leading-[1.04]">
              {taglineParts ? <>{taglineParts[1]}<br className="hidden lg:block" /><span className="lg:hidden"> </span>{taglineParts[2]}<br className="hidden lg:block" /><span className="lg:hidden"> </span><span className="text-primary-hover">{taglineParts[3]}</span></> : siteConfig.tagline}
            </h1>
            <p className="mt-6 max-w-sm text-[15px] leading-relaxed text-foreground/75 sm:text-base">
              Build on-chain automations from blocks. Choose a trigger, add actions, and activate your flow on testnet.
            </p>
            <Button asChild className="mt-6 h-12"><Link href="/app">Open builder <span aria-hidden="true">→</span></Link></Button>
            <p className="mt-3 text-xs text-muted-foreground">No wallet needed to start building.</p>
          </div>

          <div className="relative isolate min-w-0 before:pointer-events-none before:absolute before:-inset-x-4 before:-top-6 before:bottom-0 before:-z-10 before:bg-[radial-gradient(ellipse_at_50%_32%,color-mix(in_srgb,var(--primary)_12%,transparent),transparent_68%)]">
            <div className="relative h-[300px] overflow-hidden after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:top-[55%] after:bg-gradient-to-b after:from-transparent after:to-background supports-[mask-image:linear-gradient(black,transparent)]:[mask-image:linear-gradient(to_bottom,black_0%,black_55%,transparent_100%)] supports-[mask-image:linear-gradient(black,transparent)]:after:hidden md:h-[360px] lg:h-[420px]">
              <section aria-labelledby="hero-preview-title" className="min-w-0 rounded-2xl border border-border-strong bg-surface-raised p-4 shadow-xl sm:p-5 lg:rounded-[20px]">
                <div className="mb-4 flex items-center gap-3">
                  <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent text-primary-hover"><Activity className="size-5" /></span>
                  <div>
                    <h2 id="hero-preview-title" className="font-semibold tracking-tight">{largeTransactionMonitor.title}</h2>
                    <p className="text-xs text-muted-foreground">Example flow</p>
                  </div>
                </div>
                <p className="mb-4 text-sm leading-relaxed text-foreground/75">{largeTransactionMonitor.summary}</p>
                <div aria-hidden="true" className="min-w-0 rounded-xl bg-background p-2 sm:p-3">
                  <WorkflowBlocks mode="preview" draft={largeTransactionMonitor.draft} />
                </div>
              </section>
            </div>
            <p className="sr-only">
              This incomplete example starts when a token is sent on Base Sepolia, then gets the event amount and compares it with a threshold. If the condition matches, it applies a cooldown and records an alert with the transaction amount. The Otherwise branch is empty. The token address, sender address, token decimals, threshold and cooldown are required.
            </p>
          </div>
        </section>

        <section aria-labelledby="how-it-works" className="mt-16 border-t border-foreground/10 pt-12 lg:pt-20">
          <div className="text-center">
            <p className="text-xs font-semibold tracking-widest text-trigger">HOW IT WORKS</p>
            <h2 id="how-it-works" className="mx-auto mt-3 max-w-2xl text-4xl leading-[1.1] font-semibold tracking-[-0.045em] lg:text-[3.5rem]">From an idea to an <span className="text-trigger">automation.</span></h2>
            <p className="mt-3 text-base leading-relaxed text-muted-foreground">Three simple steps. No code required.</p>
          </div>
          <ol className="mt-10 grid gap-4 lg:grid-cols-3">
            {workflowSteps.map(({ category, title, detail }, index) => (
              <li key={title} className="overflow-hidden rounded-2xl border border-border bg-surface-raised">
                <div className={`${previewStyles.preview} ${index === 1 ? previewStyles.flow : ""} flex min-h-[320px] items-center justify-center border-b border-border p-4`}>{index === 0 ? <TriggerPickerPreview /> : index === 1 ? <AutomaticSavingsPreview /> : <ActivationReviewPreview />}</div>
                <div className="p-5 sm:p-6">
                  <div className="flex items-center gap-3 text-xs font-semibold tracking-widest text-muted-foreground"><span aria-hidden="true" className="font-mono text-trigger">{String(index + 1).padStart(2, "0")}</span><span aria-hidden="true" className="h-px w-5 bg-border-strong" />{category}</div>
                  <h3 className="mt-3 text-[22px] leading-tight font-semibold tracking-tight">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{detail}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-6 flex items-start gap-4 rounded-xl border border-border bg-surface-raised p-5">
            <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent text-trigger"><Repeat className="size-5" /></span>
            <div><p className="font-semibold">Your flow can keep going, even when you’re away.</p><p className="mt-1 text-sm leading-relaxed text-muted-foreground">Powered by Reactive Omni. Active flows can react with your browser closed, subject to conditions, funding and permissions.</p></div>
          </div>
          <p className="mt-3 text-center text-xs text-muted-foreground">Illustrative workflow · 10% is an example value.</p>
        </section>

        <section aria-labelledby="landing-templates" className="mt-16 border-t border-foreground/10 pt-12 sm:mt-24 sm:pt-16">
          <h2 id="landing-templates" className="text-3xl font-semibold tracking-tight sm:text-4xl">Start from a template</h2>
          <ul className="mt-8 grid gap-4 sm:grid-cols-3">
            {priorityTemplates.map(({ id, title, summary }) => (
              <li key={id} className="rounded-2xl border border-border bg-card p-5">
                <h3 className="text-lg font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-foreground/75">{summary}</p>
              </li>
            ))}
          </ul>
          <Button asChild variant="outline" className="mt-6"><Link href="/app#templates-title">Browse templates <span aria-hidden="true">→</span></Link></Button>
        </section>
        <section aria-labelledby="landing-faq" className="mt-16 border-t border-foreground/10 pt-12 sm:mt-24 sm:pt-16">
          <h2 id="landing-faq" className="text-3xl font-semibold tracking-tight sm:text-4xl">FAQ</h2>
          <div className="mt-6 max-w-2xl divide-y divide-foreground/10 border-y border-foreground/10">
            {faq.map(({ question, answer }) => (
              <details key={question}>
                <summary className="cursor-pointer rounded-sm px-1 py-4 font-medium marker:text-trigger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                  {question}
                </summary>
                <p className="px-1 pb-4 text-sm leading-relaxed text-foreground/75">{answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section aria-labelledby="build-your-flow" className="mt-16 rounded-3xl border border-border bg-accent p-6 sm:mt-24 sm:p-10">
          <h2 id="build-your-flow" className="text-3xl font-semibold tracking-tight sm:text-4xl">Build your first flow</h2>
          <Button asChild className="mt-5"><Link href="/app">Open builder <span aria-hidden="true">→</span></Link></Button>
        </section>
      </main>
    </>
  );
}
