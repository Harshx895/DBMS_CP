import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API } from '../AuthContext';
import { useAuth } from '../AuthContext';
import { useToast } from '../components/ToastContext';
import DataTable from '../components/DataTable';
import SlidePanel from '../components/SlidePanel';
import { Pencil, Trash2, Plus, X } from 'lucide-react';

export default function Employees() {
  const { user } = useAuth();
  const isManager = user?.role === 'Manager';
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [panel, setPanel] = useState({ open: false, mode: 'add', item: null });
  const [form, setForm] = useState({ name: '', email: '', dob: '', salary: '', role: 'Worker', shift: 'Morning', bonus_pct: 0, phones: [''], password: 'password123' });
  const { addToast } = useToast();

  const load = () => { setLoading(true); axios.get(`${API}/employees`).then(r => setData(r.data)).finally(() => setLoading(false)); };
  useEffect(load, []);

  const blank = () => ({ name: '', email: '', dob: '', salary: '', role: 'Worker', shift: 'Morning', bonus_pct: 0, phones: [''], password: 'password123' });
  const openAdd = () => { setForm(blank()); setPanel({ open: true, mode: 'add', item: null }); };
  const openEdit = (row) => {
    setForm({ name: row.Name, email: row.Email, dob: row.dob || '', salary: row.Salary, role: row.Role === 'Manager' ? 'Manager' : 'Worker',
      shift: row.shift || 'Morning', bonus_pct: row.bonus_pct || 0, phones: row.phones?.length ? row.phones : [''], password: '' });
    setPanel({ open: true, mode: 'edit', item: row });
  };
  const close = () => setPanel({ open: false, mode: 'add', item: null });

  const addPhone = () => setForm({...form, phones: [...form.phones, '']});
  const removePhone = (i) => setForm({...form, phones: form.phones.filter((_, idx) => idx !== i)});
  const updatePhone = (i, v) => { const p = [...form.phones]; p[i] = v; setForm({...form, phones: p}); };

  const save = async (e) => {
    e.preventDefault();
    try {
      if (panel.mode === 'add') { await axios.post(`${API}/employees`, form); addToast('Employee created'); }
      else { await axios.put(`${API}/employees/${panel.item.Emp_ID}`, form); addToast('Employee updated'); }
      close(); load();
    } catch (err) { addToast(err.response?.data?.error || 'Error', 'error'); }
  };

  const remove = async (row) => {
    if (!confirm(`Delete employee "${row.Name}"? This will cascade delete their phone numbers and role data.`)) return;
    try { await axios.delete(`${API}/employees/${row.Emp_ID}`); addToast('Employee deleted'); load(); }
    catch (err) { addToast(err.response?.data?.error || 'Error', 'error'); }
  };

  const columns = [
    { key: 'Emp_ID', label: 'ID', render: r => <span className="font-mono text-slate-400">{r.Emp_ID}</span> },
    { key: 'Name', label: 'Name', render: r => <span className="font-semibold text-slate-800">{r.Name}</span> },
    { key: 'Email', label: 'Email', render: r => <span className="text-slate-600">{r.Email}</span> },
    { key: 'Role', label: 'Role', render: r => <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${r.Role === 'Manager' ? 'bg-indigo-50 text-indigo-700' : 'bg-slate-100 text-slate-600'}`}>{r.Role}</span> },
    { key: 'Age', label: 'Age (UDF)', align: 'right', render: r => <span className="font-medium text-emerald-600">{r.Age}</span> },
    { key: 'Salary', label: 'Salary', align: 'right', render: r => <span className="font-medium">₹{parseFloat(r.Salary).toLocaleString()}</span> },
    { key: 'phones', label: 'Phones', render: r => r.phones?.length ? r.phones.join(', ') : <span className="text-slate-400">—</span> },
  ];

  return (
    <>
      <DataTable columns={columns} data={data} search={search} onSearch={setSearch}
        searchPlaceholder="Search employees..." loading={loading} onAdd={isManager ? openAdd : null} addLabel="Add Employee"
        actions={isManager ? (row) => (
          <div className="flex items-center gap-1 justify-end">
            <button onClick={() => openEdit(row)} className="p-1.5 rounded hover:bg-slate-100 text-slate-400 hover:text-indigo-600 transition"><Pencil size={15} /></button>
            <button onClick={() => remove(row)} className="p-1.5 rounded hover:bg-slate-100 text-slate-400 hover:text-rose-600 transition"><Trash2 size={15} /></button>
          </div>
        ) : null}
      />
      <SlidePanel open={panel.open} onClose={close} title={panel.mode === 'add' ? 'New Employee' : 'Edit Employee'}>
        <form onSubmit={save} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name</label>
            <input type="text" required value={form.name} onChange={e => setForm({...form, name: e.target.value})}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Email</label>
            <input type="email" required value={form.email} onChange={e => setForm({...form, email: e.target.value})}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Date of Birth</label>
              <input type="date" required value={form.dob} onChange={e => setForm({...form, dob: e.target.value})}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Salary (₹)</label>
              <input type="number" required min="15000" step="1" value={form.salary} onChange={e => setForm({...form, salary: e.target.value})}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" />
              <p className="text-[10px] text-slate-400 mt-0.5">Min ₹15,000 (MySQL Trigger enforced)</p>
            </div>
          </div>
          {panel.mode === 'add' && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Password</label>
              <input type="text" value={form.password} onChange={e => setForm({...form, password: e.target.value})}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" />
            </div>
          )}
          {/* Role Selection */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Role (EER Subclass)</label>
            <div className="flex bg-slate-100 p-1 rounded-lg">
              {['Worker', 'Manager'].map(r => (
                <button key={r} type="button" onClick={() => setForm({...form, role: r})}
                  className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition ${form.role === r ? 'bg-white shadow text-indigo-700' : 'text-slate-500'}`}>{r}</button>
              ))}
            </div>
          </div>
          {form.role === 'Worker' ? (
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Shift</label>
              <select value={form.shift} onChange={e => setForm({...form, shift: e.target.value})}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none">
                <option>Morning</option><option>Afternoon</option><option>Night</option>
              </select>
            </div>
          ) : (
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Bonus Percentage (%)</label>
              <input type="number" min="0" step="0.5" value={form.bonus_pct} onChange={e => setForm({...form, bonus_pct: e.target.value})}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" />
            </div>
          )}
          {/* Phone numbers (multivalued attribute) */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Phone Numbers (Multivalued)</label>
            <div className="space-y-2">
              {form.phones.map((ph, i) => (
                <div key={i} className="flex gap-2">
                  <input type="text" value={ph} onChange={e => updatePhone(i, e.target.value)}
                    className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="555-0101" />
                  {form.phones.length > 1 && <button type="button" onClick={() => removePhone(i)} className="p-2 text-slate-400 hover:text-rose-500"><X size={15} /></button>}
                </div>
              ))}
              <button type="button" onClick={addPhone} className="text-xs text-indigo-600 font-semibold flex items-center gap-1 hover:text-indigo-700"><Plus size={13} /> Add Phone</button>
            </div>
          </div>
          <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 rounded-lg text-sm transition">Save</button>
        </form>
      </SlidePanel>
    </>
  );
}
