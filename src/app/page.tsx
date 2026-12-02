import Link from "next/link";
import { Activity, ArrowRight, ArrowUpRight, Repeat } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ActivationReviewPreview, AutomaticSavingsPreview, TriggerPickerPreview } from "@/components/landing/HowItWorksPreviews";
import { WorkflowBlocks } from "@/components/blocks/WorkflowBlocks";
import previewStyles from "@/components/landing/HowItWorksPreviews.module.css";
import "@/components/landing/closing-cta.css";
import { ClosingCtaOrnaments } from "@/components/landing/ClosingCtaOrnaments";
import { siteConfig } from "@/config/site";
import { largeTransactionMonitor } from "@/features/templates/large-transaction-monitor";
import { FeaturedTemplates } from "@/components/landing/FeaturedTemplates";

const workflowSteps = [
  { category: "THE TRIGGER", title: "Start with a when.", detail: "Choose an event or schedule that tells your flow when to begin." },
  { category: "THE FLOW", title: "Decide what happens.", detail: "Connect blocks to check conditions, work with values, and take action." },
  { category: "THE ACTIVATION", title: "Make it happen.", detail: "Connect your wallet, review funding and permissions, then activate on testnet." },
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
          <div className="flex flex-col items-start gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs font-semibold tracking-widest text-primary-hover">START WITH AN IDEA</p>
              <h2 id="landing-templates" className="mt-3 text-4xl font-semibold tracking-[-0.045em] lg:text-5xl">Skip the blank canvas<span className="text-primary-hover">.</span></h2>
              <p className="mt-3 text-base leading-relaxed text-muted-foreground">Start with a ready-made flow. Make it work your way.</p>
            </div>
            <Button asChild variant="outline" className="min-h-11"><Link href="/app#templates-title">Browse templates <span aria-hidden="true">→</span></Link></Button>
          </div>
          <FeaturedTemplates />
        </section>
        <section aria-labelledby="build-your-flow" className="closingCta-panel mt-12 text-center lg:mt-20">
          <div className="closingCta-dots" aria-hidden="true" />
          <ClosingCtaOrnaments />
          <div className="relative z-10 mx-auto flex min-h-[340px] max-w-lg flex-col items-center justify-center px-6 py-8 lg:min-h-[420px] lg:py-16">
            <p className="text-xl font-bold tracking-[-0.05em] sm:text-2xl">when<span className="text-trigger">.</span></p>
            <h2 id="build-your-flow" className="mt-5 text-[2.75rem] font-bold leading-[1.04] tracking-[-0.06em] sm:text-5xl lg:text-7xl">
              <span className="lg:block">Ready when</span>{" "}<span className="lg:block">you are<span className="text-trigger">.</span></span>
            </h2>
            <p className="mx-auto mt-5 max-w-[420px] text-sm leading-relaxed text-muted-foreground sm:text-base">Start with a template or turn your own idea into an on-chain automation.</p>
            <Button asChild className="mt-6 min-h-12 rounded-lg px-6"><Link href="/app">Open builder <ArrowRight aria-hidden="true" className="size-4" /></Link></Button>
            <p className="mt-4 text-xs text-muted-foreground">No wallet needed to start · Testnet only</p>
          </div>
        </section>
      </main>
      <footer className="border-t border-border bg-background text-sm">
        <div className="mx-auto flex min-h-20 max-w-7xl flex-col items-center justify-center gap-2 px-4 py-5 sm:flex-row-reverse sm:justify-between sm:py-4 md:px-6">
          <a
            href="https://github.com/almoloo/when"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="When on GitHub (opens in a new tab)"
            className="inline-flex min-h-11 items-center gap-2 rounded-sm text-muted-foreground transition-colors duration-150 ease-out hover:text-primary-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring motion-reduce:transition-none"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="size-[18px]">
              <path d="M12 .75a11.25 11.25 0 0 0-3.56 21.92c.56.1.77-.24.77-.54v-2.09c-3.13.68-3.79-1.33-3.79-1.33-.51-1.3-1.25-1.65-1.25-1.65-1.02-.7.08-.69.08-.69 1.13.08 1.72 1.16 1.72 1.16 1.01 1.73 2.64 1.23 3.28.94.1-.73.39-1.23.71-1.51-2.5-.28-5.13-1.25-5.13-5.56 0-1.23.44-2.24 1.16-3.03-.12-.28-.5-1.43.11-2.98 0 0 .95-.3 3.1 1.16a10.8 10.8 0 0 1 5.64 0c2.15-1.46 3.1-1.16 3.1-1.16.61 1.55.23 2.7.11 2.98.72.79 1.16 1.8 1.16 3.03 0 4.32-2.63 5.27-5.14 5.55.4.35.76 1.03.76 2.08v3.08c0 .3.2.65.78.54A11.25 11.25 0 0 0 12 .75Z" />
            </svg>
            GitHub
            <ArrowUpRight aria-hidden="true" className="-ml-1 size-3" />
          </a>
          <p className="flex min-h-11 flex-wrap items-center justify-center gap-x-1 text-muted-foreground sm:justify-start">
            Developed by
            <a
              href="https://github.com/almoloo"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="almoloo on GitHub (opens in a new tab)"
              className="inline-flex min-h-11 min-w-11 items-center rounded-sm font-medium text-foreground transition-colors duration-150 ease-out hover:text-primary-hover hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring motion-reduce:transition-none"
            >
              almoloo
            </a>
          </p>
        </div>
      </footer>
    </>
  );
}
