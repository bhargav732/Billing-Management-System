import CrudPage from '../components/CrudPage';
import { useAuth } from '../AuthContext';

export default function Customers() {
  const { isAdmin } = useAuth();
  return (
    <CrudPage
      title="Customers"
      endpoint="/customers"
      canDelete={isAdmin}
      columns={[
        { key: 'name', label: 'Name' },
        { key: 'phone', label: 'Phone' },
        { key: 'email', label: 'Email' },
        { key: 'gstin', label: 'GSTIN' },
        { key: 'address', label: 'Address' },
      ]}
      fields={[
        { name: 'name', label: 'Customer name', required: true },
        { name: 'phone', label: 'Phone', required: true },
        { name: 'email', label: 'Email', type: 'email' },
        { name: 'gstin', label: 'GSTIN' },
        { name: 'address', label: 'Address', full: true },
      ]}
    />
  );
}
