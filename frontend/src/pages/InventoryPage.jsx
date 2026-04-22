import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API } from '../AuthContext';
import { useAuth } from '../AuthContext';
import { useToast } from '../components/ToastContext';
import DataTable from '../components/DataTable';
import SlidePanel from '../components/SlidePanel';
import { Pencil, Trash2 } from 'lucide-react';

export default function InventoryPage() {
  const { user } = useAuth();
  const isManager = user?.role === 'Manager';
  const [data, setData] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [panel, setPanel] = useState({ open: false, mode: 'add', item: null });
  const [form, setForm] = useState({ whs_id: '', product_id: '', quantity: 0 });
  const { addToast } = useToast();

  const load = () => {
    setLoading(true);
    Promise.all([axios.get(`${API}/inventory`), axios.get(`${API}/warehouses`), axios.get(`${API}/products`)])
      .then(([i, w, p]) => { setData(i.data); setWarehouses(w.data); setProducts(p.data); })
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const openAdd = () => { setForm({ whs_id: '', product_id: '', quantity: 0 }); setPanel({ open: true, mode: 'add', item: null }); };
  const openEdit = (row) => { setForm({ whs_id: row.Whs_ID, product_id: row.Product_ID, quantity: row.Quantity_On_Hand }); setPanel({ open: true, mode: 'edit', item: row }); };
  const close = () => setPanel({ open: false, mode: 'add', item: null });

  const save = async (e) => {
    e.preventDefault();
    try {
      if (panel.mode === 'add') { await axios.post(`${API}/inventory`, form); addToast('Inventory record created'); }
      else { await axios.put(`${API}/inventory/${panel.item.Whs_ID}/${panel.item.Product_ID}`, form); addToast('Inventory updated'); }
      close(); load();
    } catch (err) { addToast(err.response?.data?.error || 'Error', 'error'); }
  };

  const remove = async (row) => {
    if (!confirm(`Remove ${row.Product_Name} from warehouse ${row.Warehouse_Location}?`)) return;
    try { await axios.delete(`${API}/inventory/${row.Whs_ID}/${row.Product_ID}`); addToast('Inventory record deleted'); load(); }
    catch (err) { addToast(err.response?.data?.error || 'Error', 'error'); }
  };

  const columns = [
    { key: 'Warehouse_Location', label: 'Warehouse', render: r => <span className="font-semibold text-slate-800">{r.Warehouse_Location}</span> },
    { key: 'Product_Name', label: 'Product', render: r => <span className="font-medium text-slate-700">{r.Product_Name}</span> },
    { key: 'Quantity_On_Hand', label: 'Qty on Hand', align: 'right', render: r => (
      <span className={`font-bold ${r.Quantity_On_Hand <= 20 ? 'text-rose-600' : 'text-slate-700'}`}>
        {r.Quantity_On_Hand} {r.Quantity_On_Hand <= 20 && <span className="text-[10px] bg-rose-50 text-rose-600 px-1.5 py-0.5 rounded ml-1">LOW</span>}
      </span>
    )},
  ];

  return (
    <>
      <DataTable columns={columns} data={data} search={search} onSearch={setSearch}
        searchPlaceholder="Search inventory..." loading={loading} onAdd={isManager ? openAdd : null} addLabel="Add Stock Entry"
        actions={isManager ? (row) => (
          <div className="flex items-center gap-1 justify-end">
            <button onClick={() => openEdit(row)} className="p-1.5 rounded hover:bg-slate-100 text-slate-400 hover:text-indigo-600 transition"><Pencil size={15} /></button>
            <button onClick={() => remove(row)} className="p-1.5 rounded hover:bg-slate-100 text-slate-400 hover:text-rose-600 transition"><Trash2 size={15} /></button>
          </div>
        ) : null}
      />
      <SlidePanel open={panel.open} onClose={close} title={panel.mode === 'add' ? 'New Inventory Entry' : 'Adjust Stock'}>
        <form onSubmit={save} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Warehouse</label>
            <select required value={form.whs_id} onChange={e => setForm({...form, whs_id: e.target.value})} disabled={panel.mode === 'edit'}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none disabled:bg-slate-50">
              <option value="">Select warehouse...</option>
              {warehouses.map(w => <option key={w.Whs_ID} value={w.Whs_ID}>{w.Location}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Product</label>
            <select required value={form.product_id} onChange={e => setForm({...form, product_id: e.target.value})} disabled={panel.mode === 'edit'}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none disabled:bg-slate-50">
              <option value="">Select product...</option>
              {products.map(p => <option key={p.Product_ID} value={p.Product_ID}>{p.Product_Name}</option>)}
            </select>
            <p className="text-[10px] text-slate-400 mt-0.5">Inventory is the M:N associative entity between Warehouse & Product</p>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Quantity on Hand</label>
            <input type="number" required min="0" value={form.quantity} onChange={e => setForm({...form, quantity: e.target.value})}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" />
          </div>
          <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 rounded-lg text-sm transition">Save</button>
        </form>
      </SlidePanel>
    </>
  );
}
