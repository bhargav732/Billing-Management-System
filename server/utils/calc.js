// Central billing calculation (GST-exclusive prices, intra-state sale => CGST + SGST).
const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

export function calculateTotals(items, discountPct = 0) {
  const pct = Math.min(Math.max(Number(discountPct) || 0, 0), 100);
  let subtotal = 0;
  let taxableTotal = 0;
  let totalTax = 0;

  const lines = items.map((it) => {
    const gross = r2(it.qty * it.price);
    const taxable = r2(gross * (1 - pct / 100));
    const tax = r2((taxable * (it.gstRate || 0)) / 100);
    subtotal += gross;
    taxableTotal += taxable;
    totalTax += tax;
    return { ...it, taxable, tax, amount: r2(taxable + tax) };
  });

  subtotal = r2(subtotal);
  taxableTotal = r2(taxableTotal);
  totalTax = r2(totalTax);
  const cgst = r2(totalTax / 2);
  const sgst = r2(totalTax - cgst);
  const discountAmt = r2(subtotal - taxableTotal);
  const grandTotal = Math.round(taxableTotal + totalTax); // rounded to nearest rupee

  return { lines, subtotal, discountPct: pct, discountAmt, taxableTotal, cgst, sgst, totalTax, grandTotal };
}

export function paymentStatus(grandTotal, amountPaid) {
  if (amountPaid <= 0) return 'unpaid';
  return amountPaid >= grandTotal ? 'paid' : 'partial';
}

export { r2 };
