import { useEffect, useState, useCallback } from 'react';
import api, { errMsg } from '../api';
import Modal from './Modal';

/**
 * Reusable list + add/edit/delete page.
 * fields: [{ name, label, type?, options?, required?, createOnly?, full? }]
 * columns: [{ key, label, render? }]
 */
export default function CrudPage({ title, endpoint, columns, fields, canWrite = true, canDelete = true, defaults = {} }) {
  const [items, setItems] = useState([]);
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState(null); // null = closed, {} = new, {_id} = edit
  const [form, setForm] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get(endpoint, { params: { q } });
      setItems(data);
    } catch (e) { setError(errMsg(e)); }
    setLoading(false);
  }, [endpoint, q]);

  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  const openNew = () => { setForm({ ...defaults }); setEditing({}); setError(''); };
  const openEdit = (it) => { setForm({ ...it, ...(fields.some((f) => f.name === 'password') ? { password: '' } : {}) }); setEditing(it); setError(''); };

  const save = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const payload = { ...form };
      ['_id', '__v', 'createdAt', 'updatedAt'].forEach((k) => delete payload[k]);
      if (editing._id) {
        fields.filter((f) => f.createOnly && !payload[f.name]).forEach((f) => delete payload[f.name]);
        await api.put(`${endpoint}/${editing._id}`, payload);
      } else {
        await api.post(endpoint, payload);
      }
      setEditing(null);
      load();
    } catch (err) { setError(errMsg(err)); }
  };

  const remove = async (it) => {
    if (!window.confirm('Delete this record?')) return;
    try { await api.delete(`${endpoint}/${it._id}`); load(); } catch (e) { alert(errMsg(e)); }
  };

  return (
    <div>
      <div className="page-head">
        <h1>{title}</h1>
        <div className="row">
          <input className="search" placeholder="Search..." value={q} onChange={(e) => setQ(e.target.value)} />
          {canWrite && <button className="btn" onClick={openNew}>+ Add</button>}
        </div>
      </div>
      {error && !editing && <div className="alert">{error}</div>}
      <div className="card table-wrap">
        <table>
          <thead>
            <tr>{columns.map((c) => <th key={c.key}>{c.label}</th>)}{(canWrite || canDelete) && <th style={{ width: 130 }}>Actions</th>}</tr>
          </thead>
          <tbody>
            {items.map((it) => (
              <tr key={it._id}>
                {columns.map((c) => <td key={c.key}>{c.render ? c.render(it) : it[c.key] ?? '-'}</td>)}
                {(canWrite || canDelete) && (
                  <td>
                    {canWrite && <button className="btn small ghost" onClick={() => openEdit(it)}>Edit</button>}{' '}
                    {canDelete && <button className="btn small danger" onClick={() => remove(it)}>Delete</button>}
                  </td>
                )}
              </tr>
            ))}
            {!loading && items.length === 0 && <tr><td colSpan={columns.length + 1} className="empty">No records found</td></tr>}
          </tbody>
        </table>
      </div>

      {editing && (
        <Modal title={`${editing._id ? 'Edit' : 'Add'} ${title.replace(/s$/, '')}`} onClose={() => setEditing(null)}>
          <form onSubmit={save} className="form-grid">
            {fields.map((f) => (
              <label key={f.name} className={f.full ? 'full' : ''}>
                {f.label}{f.required && ' *'}
                {f.options ? (
                  <select value={form[f.name] ?? ''} onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}>
                    {f.options.map((o) => <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>)}
                  </select>
                ) : (
                  <input
                    type={f.type || 'text'}
                    step={f.type === 'number' ? 'any' : undefined}
                    required={f.required && !(f.createOnly && editing._id)}
                    placeholder={f.createOnly && editing._id ? 'Leave blank to keep current' : ''}
                    value={form[f.name] ?? ''}
                    onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}
                  />
                )}
              </label>
            ))}
            {error && <div className="alert full">{error}</div>}
            <div className="full row end">
              <button type="button" className="btn ghost" onClick={() => setEditing(null)}>Cancel</button>
              <button className="btn">Save</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
