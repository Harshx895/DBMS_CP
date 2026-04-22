import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API } from '../AuthContext';
import { useAuth } from '../AuthContext';
import { useToast } from '../components/ToastContext';
import DataTable from '../components/DataTable';
import SlidePanel from '../components/SlidePanel';
import { Pencil, Trash2 } from 'lucide-react';

export default function Warehouses() {
  const { user } = useAuth();
  const isManager = user?.role === 'Manager';
  const [data, setData] = useState([]);
  const [managers, setManagers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [panel, setPanel] = useState({ open: false, mode: 'add', item: null });
  const [form, setForm] = useState({ location: '', capacity: '', manager_id: '' });
  const { addToast } = useToast();

  const load = () => {
    setLoading(true);
    Promise.all([axios.get(`${API}/warehouses`), axios.get(`${API}/managers`)])
      .then(([w, m]) => { setData(w.data); setManagers(m.data); })
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const openAdd = () => { setForm({ location: '', capacity: '', manager_id: '' }); setPanel({ open: true, mode: 'add', item: null }); };
  const openEdit = (row) => { setForm({ location: row.Location, capacity: row.Capacity, manager_id: row.Manager_ID || '' }); setPanel({ open: true, mode: 'edit', item: row }); };
  const close = () => setPanel({ open: false, mode: 'add', item: null });

  const save = async (e) => {
    e.preventDefault();
    try {
      if (panel.mode === 'add') { await axios.post(`${API}/warehouses`, form); addToast('Warehouse created'); }
      else { await axios.put(`${API}/warehouses/${panel.item.Whs_ID}`, form); addToast('Warehouse updated'); }
      close(); load();
    } catch (err) { addToast(err.response?.data?.error || 'Error', 'error'); }
  };

  const remove = async (row) => {
    if (!confirm(`Delete warehouse "${row.Location}"? All inventory in this warehouse will be deleted.`)) return;
    try { await axios.delete(`${API}/warehouses/${row.Whs_ID}`); addToast('Warehouse deleted'); load(); }
    catch (err) { addToast(err.response?.data?.error || 'Error', 'error'); }
  };

  const columns = [
    { key: 'Whs_ID', label: 'ID', render: r => <span className="font-mono text-slate-400">{r.Whs_ID}</span> },
    { key: 'Location', label: 'Location', render: r => <span className="font-semibold text-slate-800">{r.Location}</span> },
    { key: 'Capacity', label: 'Capacity', align: 'right', render: r => <span>{r.Capacity.toLocaleString()} units</span> },
    { key: 'Manager_Name', label: 'Manager (1:1)', render: r => r.Manager_Name ? <span className="text-indigo-600 font-medium">{r.Manager_Name}</span> : <span className="text-slate-400">Unassigned</span> },
  ];

  return (
    <>
      <DataTable columns={columns} data={data} search={search} onSearch={setSearch}
        searchPlaceholder="Search warehouses..." loading={loading} onAdd={isManager ? openAdd : null} addLabel="Add Warehouse"
        actions={isManager ? (row) => (
          <div className="flex items-center gap-1 justify-end">
            <button onClick={() => openEdit(row)} className="p-1.5 rounded hover:bg-slate-100 text-slate-400 hover:text-indigo-600 transition"><Pencil size={15} /></button>
            <button onClick={() => remove(row)} className="p-1.5 rounded hover:bg-slate-100 text-slate-400 hover:text-rose-600 transition"><Trash2 size={15} /></button>
          </div>
        ) : null}
      />
      <SlidePanel open={panel.open} onClose={close} title={panel.mode === 'add' ? 'New Warehouse' : 'Edit Warehouse'}>
        <form onSubmit={save} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Location</label>
            <input type="text" required value={form.location} onChange={e => setForm({...form, location: e.target.value})}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="e.g. North Wing Facility, NYC" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Capacity (units)</label>
            <input type="number" required min="1" value={form.capacity} onChange={e => setForm({...form, capacity: e.target.value})}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Assigned Manager (1:1 Relationship)</label>
            <select value={form.manager_id} onChange={e => setForm({...form, manager_id: e.target.value})}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none">
              <option value="">— No Manager —</option>
              {managers.map(m => <option key={m.Emp_ID} value={m.Emp_ID}>{m.Name}</option>)}
            </select>
            <p className="text-[10px] text-slate-400 mt-0.5">Each manager can only be assigned to one warehouse (UNIQUE constraint)</p>
          </div>
          <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 rounded-lg text-sm transition">Save</button>
        </form>
      </SlidePanel>
    </>
  );
}
