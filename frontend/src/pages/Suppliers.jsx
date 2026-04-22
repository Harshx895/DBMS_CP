import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API } from '../AuthContext';
import { useAuth } from '../AuthContext';
import { useToast } from '../components/ToastContext';
import DataTable from '../components/DataTable';
import SlidePanel from '../components/SlidePanel';
import { Pencil, Trash2 } from 'lucide-react';

export default function Suppliers() {
  const { user } = useAuth();
  const isManager = user?.role === 'Manager';
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [panel, setPanel] = useState({ open: false, mode: 'add', item: null });
  const [form, setForm] = useState({ sup_name: '', email: '' });
  const { addToast } = useToast();

  const load = () => { setLoading(true); axios.get(`${API}/suppliers`).then(r => setData(r.data)).finally(() => setLoading(false)); };
  useEffect(load, []);

  const openAdd = () => { setForm({ sup_name: '', email: '' }); setPanel({ open: true, mode: 'add', item: null }); };
  const openEdit = (row) => { setForm({ sup_name: row.Sup_Name, email: row.Email || '' }); setPanel({ open: true, mode: 'edit', item: row }); };
  const close = () => setPanel({ open: false, mode: 'add', item: null });

  const save = async (e) => {
    e.preventDefault();
    try {
      if (panel.mode === 'add') { await axios.post(`${API}/suppliers`, form); addToast('Supplier created'); }
      else { await axios.put(`${API}/suppliers/${panel.item.Sup_ID}`, form); addToast('Supplier updated'); }
      close(); load();
    } catch (err) { addToast(err.response?.data?.error || 'Error', 'error'); }
  };

  const remove = async (row) => {
    if (!confirm(`Delete supplier "${row.Sup_Name}"?`)) return;
    try { await axios.delete(`${API}/suppliers/${row.Sup_ID}`); addToast('Supplier deleted'); load(); }
    catch (err) { addToast(err.response?.data?.error || 'Error', 'error'); }
  };

  const columns = [
    { key: 'Sup_ID', label: 'ID', render: r => <span className="font-mono text-slate-400">{r.Sup_ID}</span> },
    { key: 'Sup_Name', label: 'Supplier Name', render: r => <span className="font-semibold text-slate-800">{r.Sup_Name}</span> },
    { key: 'Email', label: 'Email', render: r => r.Email ? <span className="text-slate-600">{r.Email}</span> : <span className="text-slate-400">—</span> },
  ];

  return (
    <>
      <DataTable columns={columns} data={data} search={search} onSearch={setSearch}
        searchPlaceholder="Search suppliers..." loading={loading} onAdd={isManager ? openAdd : null} addLabel="Add Supplier"
        actions={isManager ? (row) => (
          <div className="flex items-center gap-1 justify-end">
            <button onClick={() => openEdit(row)} className="p-1.5 rounded hover:bg-slate-100 text-slate-400 hover:text-indigo-600 transition"><Pencil size={15} /></button>
            <button onClick={() => remove(row)} className="p-1.5 rounded hover:bg-slate-100 text-slate-400 hover:text-rose-600 transition"><Trash2 size={15} /></button>
          </div>
        ) : null}
      />
      <SlidePanel open={panel.open} onClose={close} title={panel.mode === 'add' ? 'New Supplier' : 'Edit Supplier'}>
        <form onSubmit={save} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Supplier Name</label>
            <input type="text" required value={form.sup_name} onChange={e => setForm({...form, sup_name: e.target.value})}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Email</label>
            <input type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" />
          </div>
          <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 rounded-lg text-sm transition">Save</button>
        </form>
      </SlidePanel>
    </>
  );
}
