import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errMsg, money, fmtDate } from '../api';

export default function Invoices() {
  const [data, setData] = useState({ invoices: [], page: 1, pages: 1, total: 0 });
  const [f, setF] = useState({ q: '', status: '', from: '', to: '' });
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');

  useEffect(() => {
    const t = setTimeout(() => {
      api.get('/invoices', { params: { ...f, page } }).then((r) => setData(r.data)).catch((e) => setError(errMsg(e)));
    }, 250);
    return () => clearTimeout(t);
  }, [f, page]);

  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setPage(1); };

  return (
    <div>
      <div className="page-head">
        <h1>Invoices</h1>
        <Link to="/invoices/new" className="btn">+ New Invoice</Link>
      </div>
      <div className="card filters">
        <input placeholder="Search invoice no / customer / phone" value={f.q} onChange={set('q')} />
        <select value={f.status} onChange={set('status')}>
          <option value="">All statuses</option>
          {['paid', 'partial', 'unpaid', 'cancelled'].map((s) => <option key={s}>{s}</option>)}
        </select>
        <label>From <input type="date" value={f.from} onChange={set('from')} /></label>
        <label>To <input type="date" value={f.to} onChange={set('to')} /></label>
      </div>
      {error && <div className="alert">{error}</div>}
      <div className="card table-wrap">
        <table>
          <thead><tr><th>Invoice</th><th>Date</th><th>Customer</th><th className="r">Total</th><th className="r">Balance</th><th>Status</th></tr></thead>
          <tbody>
            {data.invoices.map((i) => (
              <tr key={i._id}>
                <td><Link to={`/invoices/${i._id}`}>{i.invoiceNo}</Link></td>
                <td>{fmtDate(i.date)}</td>
                <td>{i.customerInfo?.name}</td>
                <td className="r">{money(i.grandTotal)}</td>
                <td className="r">{money(i.balance)}</td>
                <td><span className={`badge ${i.status}`}>{i.status}</span></td>
              </tr>
            ))}
            {data.invoices.length === 0 && <tr><td colSpan="6" className="empty">No invoices found</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="pager">
        <button className="btn small ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Prev</button>
        <span>Page {data.page} of {data.pages} · {data.total} invoices</span>
        <button className="btn small ghost" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next →</button>
      </div>
    </div>
  );
}
