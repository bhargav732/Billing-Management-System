import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';

export default function Layout() {
  const { user, logout, isAdmin } = useAuth();
  const nav = useNavigate();
  const links = [
    ['/', 'Dashboard'],
    ['/invoices/new', 'New Invoice'],
    ['/invoices', 'Invoices'],
    ['/products', 'Products'],
    ['/customers', 'Customers'],
    ...(isAdmin ? [['/users', 'Users']] : []),
  ];

  return (
    <div className="app">
      <aside className="sidebar no-print">
        <h2 className="brand">🧾 BillPro</h2>
        <nav>
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === '/' || to === '/invoices'} className={({ isActive }) => (isActive ? 'active' : '')}>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="userbox">
          <div>{user.name}</div>
          <small>{user.role}</small>
          <button className="btn small ghost" onClick={() => { logout(); nav('/login'); }}>Logout</button>
        </div>
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
