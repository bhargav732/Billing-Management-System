import CrudPage from '../components/CrudPage';

export default function Users() {
  return (
    <CrudPage
      title="Users"
      endpoint="/users"
      defaults={{ role: 'staff', active: true }}
      columns={[
        { key: 'name', label: 'Name' },
        { key: 'email', label: 'Email' },
        { key: 'role', label: 'Role', render: (u) => <span className="badge partial">{u.role}</span> },
        { key: 'active', label: 'Status', render: (u) => <span className={`badge ${u.active ? 'paid' : 'cancelled'}`}>{u.active ? 'active' : 'disabled'}</span> },
      ]}
      fields={[
        { name: 'name', label: 'Full name', required: true },
        { name: 'email', label: 'Email', type: 'email', required: true },
        { name: 'password', label: 'Password (min 6)', type: 'password', required: true, createOnly: true },
        { name: 'role', label: 'Role', options: ['staff', 'admin'] },
        { name: 'active', label: 'Account status', options: [{ value: true, label: 'Active' }, { value: false, label: 'Disabled' }] },
      ]}
    />
  );
}
