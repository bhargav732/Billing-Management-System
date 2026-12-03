import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import api, { errMsg, money, fmtDate } from '../api';

export default function Dashboard() {
  const [d, setD] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/dashboard').then((r) => setD(r.data)).catch((e) => setError(errMsg(e)));
  }, []);

  if (error) return <div className="alert">{error}</div>;
  if (!d) return <p className="muted">Loading dashboard...</p>;

  const stats = [
    ['Today\'s sales', money(d.today.total), `${d.today.count} invoice(s)`],
    ['This month', money(d.month.total), `${d.month.count} invoice(s)`],
    ['Outstanding dues', money(d.outstanding.total), `${d.outstanding.count} unpaid / partial`],
    ['Products / Customers', `${d.productCount} / ${d.customerCount}`, 'in database'],
  ];

  return (
    <div>
      <div className="page-head">
        <h1>Dashboard</h1>
        <Link to="/invoices/new" className="btn">+ New Invoice</Link>
      </div>

      <div className="stats">
        {stats.map(([label, value, sub]) => (
          <div className="card stat" key={label}>
            <span className="muted">{label}</span>
            <strong>{value}</strong>
            <small className="muted">{sub}</small>
          </div>
        ))}
      </div>

      <div className="grid-2">
        <div className="card">
          <h3>Sales - last 7 days</h3>
          <div style={{ height: 260 }}>
            <ResponsiveContainer>
              <BarChart data={d.daily}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" />
                <YAxis tickFormatter={(v) => (v >= 1000 ? `${v / 1000}k` : v)} />
                <Tooltip formatter={(v) => money(v)} />
                <Bar dataKey="total" fill="#4f46e5" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h3>Low stock alerts</h3>
          {d.lowStock.length === 0 && <p className="muted">All products are sufficiently stocked 🎉</p>}
          <ul className="list">
            {d.lowStock.map((p) => (
              <li key={p._id}><span>{p.name}</span><span className="badge unpaid">{p.stock} left</span></li>
            ))}
          </ul>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3>Top selling products</h3>
          <ul className="list">
            {d.topProducts.map((p) => (
              <li key={p._id}><span>{p._id} <small className="muted">x{p.qty}</small></span><strong>{money(p.revenue)}</strong></li>
            ))}
            {d.topProducts.length === 0 && <p className="muted">No sales yet.</p>}
          </ul>
        </div>
        <div className="card">
          <h3>Recent invoices</h3>
          <ul className="list">
            {d.recent.map((i) => (
              <li key={i._id}>
                <Link to={`/invoices/${i._id}`}>{i.invoiceNo}</Link>
                <span className="muted">{i.customerInfo?.name} · {fmtDate(i.date)}</span>
                <strong>{money(i.grandTotal)}</strong>
              </li>
            ))}
            {d.recent.length === 0 && <p className="muted">No invoices yet.</p>}
          </ul>
        </div>
      </div>
    </div>
  );
}
