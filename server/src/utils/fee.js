import { round2 } from "./http.js";

/** Estimated fee = Σ (estimated weight × unit price saved in the request) */
export function calcEstimatedFee(items) {
  return round2(items.reduce((sum, it) => sum + Number(it.estimatedWeight) * Number(it.unitPrice), 0));
}

/**
 * Final fee = Σ (actual weight × SAVED price per kg).
 * Always computed on the backend — operator can never send an amount or a price.
 */
export function calcFinalFee(items) {
  let total = 0;
  for (const it of items) {
    if (it.actualWeight === null || it.actualWeight === undefined) {
      throw new Error(`Actual weight missing for ${it.name}`);
    }
    it.subtotal = round2(Number(it.actualWeight) * Number(it.unitPrice));
    total += it.subtotal;
  }
  return round2(total);
}

/** recyclable + non recyclable must equal actual collected weight (0.01 kg tolerance) */
export function recyclingSplitIsValid(actual, recyclable, nonRecyclable) {
  return Math.abs(Number(recyclable) + Number(nonRecyclable) - Number(actual)) < 0.01;
}

/** e.g. WC-20261219-7K3QZ */
export function generateRequestNo(date = new Date()) {
  const d = date.toISOString().slice(0, 10).replace(/-/g, "");
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase().padEnd(5, "X");
  return `WC-${d}-${rand}`;
}
