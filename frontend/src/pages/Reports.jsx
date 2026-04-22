import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API } from '../AuthContext';
import { Layers, ShieldAlert, BadgeCheck, Calculator } from 'lucide-react';

const SectionCard = ({ icon: Icon, color, title, sqlNote, children }) => (
  <div className={`bg-white rounded-xl border shadow-sm overflow-hidden border-t-4 ${color}`}>
    <div className="px-5 py-4 border-b border-slate-100">
      <h3 className="text-base font-bold text-slate-800 flex items-center gap-2"><Icon size={18} />{title}</h3>
      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">{sqlNote}</p>
    </div>
    <div className="overflow-x-auto">{children}</div>
  </div>
);

export default function Reports() {
  const [valuation, setValuation] = useState([]);
  const [directory, setDirectory] = useState([]);
  const [lowStock, setLowStock] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      axios.get(`${API}/reports/valuation`),
      axios.get(`${API}/reports/directory`),
      axios.get(`${API}/reports/low-stock`),
    ]).then(([v, d, l]) => {
      setValuation(v.data); setDirectory(d.data); setLowStock(l.data);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="space-y-4">{[1,2,3].map(i => <div key={i} className="h-48 bg-white rounded-xl animate-pulse" />)}</div>;

  return (
    <div className="space-y-6">
      {/* 1. Stock Valuation View */}
      <SectionCard icon={Layers} color="border-t-indigo-500" title="Stock Valuation" sqlNote="SQL View: Stock_Valuation_View (JOIN + Computed Column)">
        <table className="w-full text-sm text-left">
          <thead><tr className="bg-slate-50 text-xs text-slate-500 uppercase border-b border-slate-100">
            <th className="px-4 py-3">Warehouse</th><th className="px-4 py-3">Product</th>
            <th className="px-4 py-3 text-right">Qty</th><th className="px-4 py-3 text-right">Unit Price</th>
            <th className="px-4 py-3 text-right">Total Value</th>
          </tr></thead>
          <tbody>
            {valuation.map((r, i) => (
              <tr key={i} className="border-b border-slate-50 hover:bg-slate-50/50">
                <td className="px-4 py-2.5 text-slate-600">{r.Location}</td>
                <td className="px-4 py-2.5 font-semibold text-slate-800">{r.Product_Name}</td>
                <td className="px-4 py-2.5 text-right">{r.Quantity_On_Hand}</td>
                <td className="px-4 py-2.5 text-right">₹{parseFloat(r.Unit_Price).toFixed(2)}</td>
                <td className="px-4 py-2.5 text-right font-bold text-indigo-600">₹{parseFloat(r.Total_Value).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </SectionCard>

      {/* 2. Employee Directory View */}
      <SectionCard icon={BadgeCheck} color="border-t-emerald-500" title="Employee Directory" sqlNote="SQL View: Employee_Directory_View + UDF CalculateAge()">
        <table className="w-full text-sm text-left">
          <thead><tr className="bg-slate-50 text-xs text-slate-500 uppercase border-b border-slate-100">
            <th className="px-4 py-3">ID</th><th className="px-4 py-3">Name</th><th className="px-4 py-3">Email</th>
            <th className="px-4 py-3">Role</th><th className="px-4 py-3 text-right">Age (UDF)</th>
            <th className="px-4 py-3 text-right">Salary</th>
          </tr></thead>
          <tbody>
            {directory.map(e => (
              <tr key={e.Emp_ID} className="border-b border-slate-50 hover:bg-slate-50/50">
                <td className="px-4 py-2.5 font-mono text-slate-400">{e.Emp_ID}</td>
                <td className="px-4 py-2.5 font-semibold text-slate-800">{e.Name}</td>
                <td className="px-4 py-2.5 text-slate-600">{e.Email}</td>
                <td className="px-4 py-2.5"><span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${e.Role === 'Manager' ? 'bg-indigo-50 text-indigo-700' : 'bg-slate-100 text-slate-600'}`}>{e.Role}</span></td>
                <td className="px-4 py-2.5 text-right font-bold text-emerald-600">{e.Age}</td>
                <td className="px-4 py-2.5 text-right font-medium">₹{parseFloat(e.Salary).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </SectionCard>

      {/* 3. Low Stock Alerts via Cursor */}
      <SectionCard icon={ShieldAlert} color="border-t-rose-500" title="Low Stock Alerts" sqlNote="SQL Cursor: GetLowStockAlerts() Stored Procedure">
        {lowStock.length === 0 ? (
          <div className="p-6 text-center text-slate-400 text-sm">No low-stock items detected by cursor scan.</div>
        ) : (
          <table className="w-full text-sm text-left">
            <thead><tr className="bg-rose-50 text-xs text-rose-600 uppercase border-b border-rose-100">
              <th className="px-4 py-3">Warehouse</th><th className="px-4 py-3">Product</th>
              <th className="px-4 py-3 text-right">Current Qty</th><th className="px-4 py-3 text-right">Reorder Level</th>
            </tr></thead>
            <tbody>
              {lowStock.map((r, i) => (
                <tr key={i} className="border-b border-rose-50 bg-rose-50/30">
                  <td className="px-4 py-2.5 text-slate-600">Warehouse #{r.whs_id}</td>
                  <td className="px-4 py-2.5 font-semibold text-slate-800">{r.product_name}</td>
                  <td className="px-4 py-2.5 text-right font-bold text-rose-600">{r.qty}</td>
                  <td className="px-4 py-2.5 text-right text-slate-500">{r.reorder_lvl}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </SectionCard>
    </div>
  );
}
