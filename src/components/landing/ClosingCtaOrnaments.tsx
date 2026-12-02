import { ArrowDownToLine, ArrowRightLeft, Calculator, Clock, CodeXml, Vault } from "lucide-react";
import { blockCatalog } from "@/lib/workflow/block-catalog";


const savings = [
  { ...blockCatalog.tokenReceived, icon: ArrowDownToLine },
  { ...blockCatalog.getEventData, icon: CodeXml },
  { ...blockCatalog.calculate, icon: Calculator },
  { ...blockCatalog.deposit, icon: Vault },
];

const payment = [
  { ...blockCatalog.scheduled, icon: Clock },
  { ...blockCatalog.transfer, icon: ArrowRightLeft },
];

function FlowStack({ blocks, side }: { blocks: (typeof savings[number] | typeof payment[number])[]; side: "left" | "right" }) {
  return (
    <div className={`closingCta-flow closingCta-${side}`}>
      {blocks.map(({ label, category, icon: Icon }) => (
        <div className="closingCta-step" key={label}>
          <div className="closingCta-block">
            <span className={`closingCta-icon closingCta-${category.toLowerCase()}`}><Icon size={16} /></span>
            <div className="min-w-0 text-left">
              <p className="text-[9px] font-semibold tracking-wider text-muted-foreground">{category.toUpperCase()}</p>
              <p className="mt-0.5 text-xs font-semibold">{label}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ClosingCtaOrnaments() {
  return (
    <div className="closingCta-ornaments" aria-hidden="true">
      <FlowStack blocks={savings} side="left" />
      <FlowStack blocks={payment} side="right" />
    </div>
  );
}
