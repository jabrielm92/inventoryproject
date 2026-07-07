import { TransactionReason, TransactionType } from "@prisma/client";

export const SCAN_IN_REASONS: TransactionReason[] = [
  TransactionReason.RECEIVED,
  TransactionReason.RETURNED,
];

export const SCAN_OUT_REASONS: TransactionReason[] = [
  TransactionReason.USED_ON_JOB,
  TransactionReason.DAMAGED,
];

export const REASON_LABELS: Record<TransactionReason, string> = {
  RECEIVED: "Received",
  USED_ON_JOB: "Used on job",
  RETURNED: "Returned",
  DAMAGED: "Damaged",
  CORRECTION: "Correction",
  INITIAL_COUNT: "Initial count",
};

export const TYPE_LABELS: Record<TransactionType, string> = {
  SCAN_IN: "Scan in",
  SCAN_OUT: "Scan out",
  CORRECTION: "Correction",
};
