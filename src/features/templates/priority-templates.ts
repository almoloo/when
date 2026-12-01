import { automaticSavings } from "./automatic-savings";
import { crossChainPayment } from "./cross-chain-payment";
import { largeTransactionMonitor } from "./large-transaction-monitor";

export const priorityTemplates = [automaticSavings, largeTransactionMonitor, crossChainPayment] as const;
