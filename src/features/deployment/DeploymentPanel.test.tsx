import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Workflow } from "../../lib/workflow/schema";
import { DeploymentProgress } from "./DeploymentPanel";

describe("deployment progress", () => {
  const local = {
    trigger: { kind: "scheduled" },
    destinationChainId: null,
  } as Workflow;

  it("omits destination setup for a Lasna-only workflow", () => {
    const markup = renderToStaticMarkup(<DeploymentProgress workflow={local} />);
    expect(markup).toContain("Local execution on Lasna");
    expect(markup).not.toContain("Destination");
    expect(markup).toContain('aria-current="step"');
  });

  it("keeps origin and destination roles on a same-chain route", () => {
    const sameChain = {
      ...local,
      trigger: { kind: "contractEvent", chainId: 84532 },
      destinationChainId: 84532,
    } as Workflow;
    const markup = renderToStaticMarkup(<DeploymentProgress workflow={sameChain} />);
    expect(markup.match(/Base Sepolia/g)).toHaveLength(2);
    expect(markup).toContain("Origin · Reactive network · Destination");
  });

  it("shows a verified creation as complete without claiming activation", () => {
    const markup = renderToStaticMarkup(<DeploymentProgress workflow={local} current="Activation" verifiedCreation />);
    expect(markup.match(/>Complete</g)).toHaveLength(2);
    expect(markup).toContain('aria-current="step"');
  });

  it("completes destination setup while activation is still awaiting review", () => {
    const crossChain = { ...local, destinationChainId: 1301 } as Workflow;
    const markup = renderToStaticMarkup(<DeploymentProgress workflow={crossChain} current="Activation"
      verifiedCreation verifiedDestination />);
    expect(markup.match(/>Complete</g)).toHaveLength(3);
    expect(markup).toContain('aria-current="step"');
  });
});
