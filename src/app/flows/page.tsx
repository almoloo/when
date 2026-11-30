import { MyFlows } from "@/features/flows/MyFlows";

export default function MyFlowsPage() {
  return (
    <section aria-labelledby="flows-title" className="space-y-5">
      <h1 id="flows-title" className="text-3xl font-semibold tracking-tight">My Flows</h1>
      <MyFlows />
    </section>
  );
}
