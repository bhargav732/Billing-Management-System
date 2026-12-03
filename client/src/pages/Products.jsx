import CrudPage from '../components/CrudPage';
import { useAuth } from '../AuthContext';
import { money } from '../api';

export default function Products() {
  const { isAdmin } = useAuth();
  return (
    <CrudPage
      title="Products"
      endpoint="/products"
      canWrite={isAdmin}
      canDelete={isAdmin}
      defaults={{ gstRate: 18, unit: 'pcs', stock: 0, lowStockLevel: 5, category: 'General' }}
      columns={[
        { key: 'sku', label: 'SKU' },
        { key: 'name', label: 'Name' },
        { key: 'category', label: 'Category' },
        { key: 'price', label: 'Price', render: (p) => money(p.price) },
        { key: 'gstRate', label: 'GST', render: (p) => `${p.gstRate}%` },
        { key: 'stock', label: 'Stock', render: (p) => <span className={p.stock <= p.lowStockLevel ? 'badge unpaid' : ''}>{p.stock} {p.unit}</span> },
      ]}
      fields={[
        { name: 'name', label: 'Product name', required: true },
        { name: 'sku', label: 'SKU', required: true },
        { name: 'category', label: 'Category' },
        { name: 'unit', label: 'Unit (pcs, kg...)' },
        { name: 'price', label: 'Price (excl. GST)', type: 'number', required: true },
        { name: 'gstRate', label: 'GST rate %', options: [0, 5, 12, 18, 28].map((v) => ({ value: v, label: `${v}%` })) },
        { name: 'stock', label: 'Stock', type: 'number', required: true },
        { name: 'lowStockLevel', label: 'Low-stock alert at', type: 'number' },
      ]}
    />
  );
}
