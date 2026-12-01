import { approvalWatchdog } from "./approval-watchdog";
import { automaticDonation } from "./automatic-donation";
import { oneTimeReward } from "./one-time-reward";
import { priorityTemplates } from "./priority-templates";
import { recurringPayment } from "./recurring-payment";
import { revenueSplitter } from "./revenue-splitter";

export const templateCatalog = [
  ...priorityTemplates,
  approvalWatchdog,
  automaticDonation,
  recurringPayment,
  revenueSplitter,
  oneTimeReward,
] as const;
