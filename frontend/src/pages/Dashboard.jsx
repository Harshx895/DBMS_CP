import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API } from '../AuthContext';
import { useAuth } from '../AuthContext';
import { Package, ShoppingCart, Users, Warehouse, IndianRupee, Truck, UserCheck } from 'lucide-react';
import { Bar, Doughnut } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement } from 'chart.js';
ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement);

const StatCard = ({ label, value, icon: Icon, color }) => (
  <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{label}</p>
        <h3 className="text-2xl font-bold text-slate-800 mt-1">{value}</h3>
      </div>
      <div className={`p-2.5 rounded-lg ${color}`}><Icon size={20} /></div>
    </div>
  </div>
);

export default function Dashboard() {
  const { user } = useAuth();
  const [d, setD] = useState(null);

  useEffect(() => {
    axios.get(`${API}/dashboard`).then(r => setD(r.data)).catch(console.error);
  }, []);

  if (!d) return <div className="grid grid-cols-2 md:grid-cols-4 gap-4">{Array.from({length:4}).map((_,i) => <div key={i} className="h-28 bg-white rounded-xl animate-pulse" />)}</div>;

  const catLabels = d.category_breakdown.map(c => c.Cat_Name);
  const catQty = d.category_breakdown.map(c => c.total_qty);
  const colors = ['#4f46e5','#10b981','#f59e0b','#ec4899','#8b5cf6','#06b6d4'];

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Products" value={d.products} icon={Package} color="bg-indigo-50 text-indigo-600" />
        <StatCard label="Orders" value={d.orders} icon={ShoppingCart} color="bg-emerald-50 text-emerald-600" />
        <StatCard label="Employees" value={d.employees} icon={Users} color="bg-amber-50 text-amber-600" />
        <StatCard label="Warehouses" value={d.warehouses} icon={Warehouse} color="bg-rose-50 text-rose-600" />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard label="Suppliers" value={d.suppliers} icon={Truck} color="bg-purple-50 text-purple-600" />
        <StatCard label="Customers" value={d.customers} icon={UserCheck} color="bg-cyan-50 text-cyan-600" />
        {user?.role === 'Manager' && (
          <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-xl p-5 shadow-sm text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Net Inventory Value</p>
                <h3 className="text-2xl font-bold mt-1">₹{d.inventory_value.toLocaleString(undefined, {minimumFractionDigits:2})}</h3>
              </div>
              <div className="p-2.5 rounded-lg bg-white/10"><IndianRupee size={20} /></div>
            </div>
          </div>
        )}
      </div>

      {/* Charts */}
      {user?.role === 'Manager' && d.category_breakdown.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider mb-4">Stock by Category</h3>
            <div className="h-56">
              <Bar data={{ labels: catLabels, datasets: [{ label: 'Units', data: catQty, backgroundColor: colors, borderRadius: 6 }] }}
                options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }} />
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider mb-4">Category Distribution</h3>
            <div className="h-56">
              <Doughnut data={{ labels: catLabels, datasets: [{ data: catQty, backgroundColor: colors, borderWidth: 0 }] }}
                options={{ responsive: true, maintainAspectRatio: false, cutout: '70%' }} />
            </div>
          </div>
        </div>
      )}

      {/* Recent orders */}
      {d.recent_orders.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider mb-3">Recent Orders</h3>
          <table className="w-full text-sm text-left">
            <thead><tr className="text-xs text-slate-500 uppercase border-b border-slate-100">
              <th className="py-2 pr-4">ID</th><th className="py-2 pr-4">Date</th><th className="py-2 pr-4">Type</th><th className="py-2">Partner</th>
            </tr></thead>
            <tbody>{d.recent_orders.map(o => (
              <tr key={o.Order_ID} className="border-b border-slate-50">
                <td className="py-2 pr-4 font-mono text-slate-500">#{o.Order_ID}</td>
                <td className="py-2 pr-4 text-slate-600">{new Date(o.Order_Date).toLocaleDateString()}</td>
                <td className="py-2 pr-4">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${o.Order_Type === 'INBOUND' ? 'bg-blue-50 text-blue-700' : 'bg-orange-50 text-orange-700'}`}>{o.Order_Type}</span>
                </td>
                <td className="py-2 text-slate-700 font-medium">{o.Customer_Name || o.Supplier_Name || '—'}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}
