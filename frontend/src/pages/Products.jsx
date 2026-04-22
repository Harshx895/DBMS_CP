import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API } from '../AuthContext';
import { useAuth } from '../AuthContext';
import { useToast } from '../components/ToastContext';
import DataTable from '../components/DataTable';
import SlidePanel from '../components/SlidePanel';
import { Pencil, Trash2 } from 'lucide-react';

export default function Products() {
  const { user } = useAuth();
  const isManager = user?.role === 'Manager';
  const [data, setData] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [panel, setPanel] = useState({ open: false, mode: 'add', item: null });
  const [form, setForm] = useState({ product_name: '', unit_price: '', reorder_lvl: 10, category_id: '' });
  const { addToast } = useToast();

  const load = () => {
    setLoading(true);
    Promise.all([axios.get(`${API}/products`), axios.get(`${API}/categories`)])
      .then(([p, c]) => { setData(p.data); setCategories(c.data); })
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const openAdd = () => { setForm({ product_name: '', unit_price: '', reorder_lvl: 10, category_id: '' }); setPanel({ open: true, mode: 'add', item: null }); };
  const openEdit = (row) => { setForm({ product_name: row.Product_Name, unit_price: row.Unit_Price, reorder_lvl: row.Reorder_Lvl, category_id: row.Category_ID || '' }); setPanel({ open: true, mode: 'edit', item: row }); };
  const close = () => setPanel({ open: false, mode: 'add', item: null });

  const save = async (e) => {
    e.preventDefault();
    try {
      if (panel.mode === 'add') { await axios.post(`${API}/products`, form); addToast('Product created'); }
      else { await axios.put(`${API}/products/${panel.item.Product_ID}`, form); addToast('Product updated'); }
      close(); load();
    } catch (err) { addToast(err.response?.data?.error || 'Error', 'error'); }
  };

  const remove = async (row) => {
    if (!confirm(`Delete product "${row.Product_Name}"? This will also delete related inventory and order items.`)) return;
    try { await axios.delete(`${API}/products/${row.Product_ID}`); addToast('Product deleted'); load(); }
    catch (err) { addToast(err.response?.data?.error || 'Error', 'error'); }
  };

  const columns = [
    { key: 'Product_ID', label: 'ID', render: r => <span className="font-mono text-slate-400">#{r.Product_ID}</span> },
    { key: 'Product_Name', label: 'Product Name', render: r => <span className="font-semibold text-slate-800">{r.Product_Name}</span> },
    { key: 'Cat_Name', label: 'Category', render: r => r.Cat_Name ? <span className="bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded text-xs font-semibold">{r.Cat_Name}</span> : <span className="text-slate-400">—</span> },
    { key: 'Unit_Price', label: 'Price', align: 'right', render: r => <span className="font-medium">₹{parseFloat(r.Unit_Price).toFixed(2)}</span> },
    { key: 'Reorder_Lvl', label: 'Reorder Lvl', align: 'right' },
  ];

  return (
    <>
      <DataTable columns={columns} data={data} search={search} onSearch={setSearch}
        searchPlaceholder="Search products..." loading={loading} onAdd={isManager ? openAdd : null} addLabel="Add Product"
        actions={isManager ? (row) => (
          <div className="flex items-center gap-1 justify-end">
            <button onClick={() => openEdit(row)} className="p-1.5 rounded hover:bg-slate-100 text-slate-400 hover:text-indigo-600 transition"><Pencil size={15} /></button>
            <button onClick={() => remove(row)} className="p-1.5 rounded hover:bg-slate-100 text-slate-400 hover:text-rose-600 transition"><Trash2 size={15} /></button>
          </div>
        ) : null}
      />
      <SlidePanel open={panel.open} onClose={close} title={panel.mode === 'add' ? 'New Product' : 'Edit Product'}>
        <form onSubmit={save} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Product Name</label>
            <input type="text" required value={form.product_name} onChange={e => setForm({...form, product_name: e.target.value})}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Unit Price (₹)</label>
              <input type="number" required min="0.01" step="0.01" value={form.unit_price} onChange={e => setForm({...form, unit_price: e.target.value})}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Reorder Level</label>
              <input type="number" min="0" value={form.reorder_lvl} onChange={e => setForm({...form, reorder_lvl: e.target.value})}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Category</label>
            <select value={form.category_id} onChange={e => setForm({...form, category_id: e.target.value})}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none">
              <option value="">— None —</option>
              {categories.map(c => <option key={c.Category_ID} value={c.Category_ID}>{c.Cat_Name}</option>)}
            </select>
          </div>
          <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 rounded-lg text-sm transition">Save</button>
        </form>
      </SlidePanel>
    </>
  );
}
