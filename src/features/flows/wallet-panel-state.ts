export function walletPanelState(status: "connecting" | "reconnecting" | "connected" | "disconnected", hadOwner: boolean) {
  if (status === "disconnected") return "disconnected";
  return hadOwner ? "switching" : "loading";
}
