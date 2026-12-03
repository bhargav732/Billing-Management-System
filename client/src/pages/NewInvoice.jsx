import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { errMsg, money } from '../api';

const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

// Mirrors server/utils/calc.js for the live preview. The server recalculates on save.
function totals(rows, pct) {
  const p = Math.min(Math.max(Number(pct) || 0, 0), 100);
  let subtotal = 0, taxable = 0, tax = 0;
  rows.forEach((r) => {
    const gross = r2(r.qty * r.product.price);
    const t = r2(gross * (1 - p / 100));
    subtotal += gross; taxable += t; tax += r2((t * r.product.gstRate) / 100);
  });
  subtotal = r2(subtotal); taxable = r2(taxable); tax = r2(tax);
  return { subtotal, discount: r2(subtotal - taxable), taxable, tax, cgst: r2(tax / 2), sgst: r2(tax - r2(tax / 2)), grand: Math.round(taxable + tax) };
}

export default function NewInvoice() {
  const nav = useNavigate();
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [rows, setRows] = useState([]); // [{ product, qty }]
  const [customer, setCustomer] = useState('');
  const [search, setSearch] = useState('');
  const [discountPct, setDiscountPct] = useState(0);
  const [paid, setPaid] = useState('');
  const [method, setMethod] = useState('cash');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get('/products').then((r) => setProducts(r.data)).catch((e) => setError(errMsg(e)));
    api.get('/customers').then((r) => setCustomers(r.data)).catch(() => {});
  }, []);

  const t = useMemo(() => totals(rows, discountPct), [rows, discountPct]);
  const balance = r2(t.grand - (Number(paid) || 0));

  const matches = search.trim()
    ? products.filter((p) => `${p.name} ${p.sku}`.toLowerCase().includes(search.toLowerCase())).slice(0, 6)
    : [];

  const add = (p) => {
    setError('');
    setRows((cur) => {
      const ex = cur.find((r) => r.product._id === p._id);
      if (ex) return cur.map((r) => (r === ex ? { ...r, qty: Math.min(r.qty + 1, p.stock) } : r));
      return [...cur, { product: p, qty: 1 }];
    });
    setSearch('');
  };
  const setQty = (id, v) => setRows(rows.map((r) => (r.product._id === id ? { ...r, qty: Math.max(1, Math.min(parseInt(v) || 1, r.product.stock)) } : r)));
  const remove = (id) => setRows(rows.filter((r) => r.product._id !== id));

  const submit = async () => {
    setError('');
    if (rows.length === 0) return setError('Add at least one product');
    if ((Number(paid) || 0) > t.grand) return setError('Amount paid cannot exceed the total');
    setBusy(true);
    try {
      const { data } = await api.post('/invoices', {
        customer: customer || undefined,
        items: rows.map((r) => ({ product: r.product._id, qty: r.qty })),
        discountPct: Number(discountPct) || 0,
        amountPaid: Number(paid) || 0,
        paymentMethod: method,
        notes,
      });
      nav(`/invoices/${data._id}`);
    } catch (e) { setError(errMsg(e)); setBusy(false); }
  };

  return (
    <div>
      <div className="page-head"><h1>New Invoice</h1></div>
      {error && <div className="alert">{error}</div>}
      <div className="grid-main">
        <div>
          <div className="card">
            <h3>Add products</h3>
            <input className="wide" placeholder="Type product name or SKU..." value={search} onChange={(e) => setSearch(e.target.value)} />
            {matches.length > 0 && (
              <ul className="suggest">
                {matches.map((p) => (
                  <li key={p._id} className={p.stock < 1 ? 'disabled' : ''} onClick={() => p.stock > 0 && add(p)}>
                    <span>{p.name} <small className="muted">({p.sku})</small></span>
                    <span>{money(p.price)} · {p.stock > 0 ? `${p.stock} in stock` : 'out of stock'}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="card table-wrap">
            <table>
              <thead><tr><th>Item</th><th className="r">Price</th><th style={{ width: 90 }}>Qty</th><th className="r">GST</th><th className="r">Amount</th><th /></tr></thead>
              <tbody>
                {rows.map((r) => {
                  const line = r2(r.qty * r.product.price * (1 - (Number(discountPct) || 0) / 100));
                  return (
                    <tr key={r.product._id}>
                      <td>{r.product.name}<br /><small className="muted">{r.product.sku}</small></td>
                      <td className="r">{money(r.product.price)}</td>
                      <td><input type="number" min="1" max={r.product.stock} value={r.qty} onChange={(e) => setQty(r.product._id, e.target.value)} /></td>
                      <td className="r">{r.product.gstRate}%</td>
                      <td className="r">{money(r2(line * (1 + r.product.gstRate / 100)))}</td>
                      <td><button className="btn small danger" onClick={() => remove(r.product._id)}>✕</button></td>
                    </tr>
                  );
                })}
                {rows.length === 0 && <tr><td colSpan="6" className="empty">Search and click a product to add it</td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card summary">
          <h3>Bill details</h3>
          <label>Customer
            <select value={customer} onChange={(e) => setCustomer(e.target.value)}>
              <option value="">Walk-in customer</option>
              {customers.map((c) => <option key={c._id} value={c._id}>{c.name} - {c.phone}</option>)}
            </select>
          </label>
          <label>Discount %<input type="number" min="0" max="100" value={discountPct} onChange={(e) => setDiscountPct(e.target.value)} /></label>

          <dl>
            <div><dt>Subtotal</dt><dd>{money(t.subtotal)}</dd></div>
            <div><dt>Discount</dt><dd>- {money(t.discount)}</dd></div>
            <div><dt>CGST</dt><dd>{money(t.cgst)}</dd></div>
            <div><dt>SGST</dt><dd>{money(t.sgst)}</dd></div>
            <div className="grand"><dt>Total</dt><dd>{money(t.grand)}</dd></div>
          </dl>

          <label>Amount paid now
            <input type="number" min="0" step="any" placeholder="0" value={paid} onChange={(e) => setPaid(e.target.value)} />
          </label>
          <button type="button" className="btn small ghost" onClick={() => setPaid(String(t.grand))}>Mark fully paid</button>
          <label>Payment method
            <select value={method} onChange={(e) => setMethod(e.target.value)}>
              {['cash', 'upi', 'card', 'bank'].map((m) => <option key={m}>{m}</option>)}
            </select>
          </label>
          <label>Notes<input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional" /></label>
          <p className="muted">Balance due: <strong>{money(Math.max(balance, 0))}</strong></p>
          <button className="btn block" disabled={busy || rows.length === 0} onClick={submit}>{busy ? 'Saving...' : 'Generate Invoice'}</button>
        </div>
      </div>
    </div>
  );
}
