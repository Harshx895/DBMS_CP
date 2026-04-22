import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API } from '../AuthContext';
import { useAuth } from '../AuthContext';
import { useToast } from '../components/ToastContext';
import { ArrowUpFromLine, ArrowDownToLine, Send, ChevronDown, ChevronRight } from 'lucide-react';

export default function Orders() {
  const { user } = useAuth();
  const isManager = user?.role === 'Manager';
  const [customers, setCustomers] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [expandedOrder, setExpandedOrder] = useState(null);

  const [orderType, setOrderType] = useState('OUTBOUND');
  const [form, setForm] = useState({ partner_id: '', product_id: '', quantity: 1 });
  const [submitting, setSubmitting] = useState(false);
  const { addToast } = useToast();

  const load = () => {
    Promise.all([
      axios.get(`${API}/orders`),
      axios.get(`${API}/customers`),
      axios.get(`${API}/suppliers`),
      axios.get(`${API}/products`),
    ]).then(([o, c, s, p]) => {
      setOrders(o.data); setCustomers(c.data); setSuppliers(s.data); setProducts(p.data);
    });
  };
  useEffect(load, []);
  useEffect(() => { setForm(f => ({...f, partner_id: ''})); }, [orderType]);

  const submit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (orderType === 'OUTBOUND') {
        await axios.post(`${API}/orders/outbound`, {
          customer_id: form.partner_id, product_id: form.product_id, quantity: form.quantity
        });
      } else {
        await axios.post(`${API}/orders/inbound`, {
          supplier_id: form.partner_id, product_id: form.product_id, quantity: form.quantity
        });
      }
      addToast(`${orderType} order processed successfully`);
      load();
    } catch (err) {
      addToast(err.response?.data?.error || 'Transaction Failed', 'error');
    } finally { setSubmitting(false); }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
      {/* Order Form */}
      <div className="xl:col-span-1">
        <div className={`bg-white rounded-xl border shadow-sm p-5 border-t-4 transition-colors ${
          orderType === 'OUTBOUND' ? 'border-t-rose-500' : 'border-t-blue-500'
        }`}>
          <h3 className="text-base font-bold text-slate-800 mb-4 flex items-center gap-2">
            {orderType === 'OUTBOUND' ? <><ArrowUpFromLine size={18} className="text-rose-500" /> Outbound Order</> : <><ArrowDownToLine size={18} className="text-blue-500" /> Inbound Shipment</>}
          </h3>

          {/* Toggle */}
          <div className="flex bg-slate-100 p-1 rounded-lg mb-5">
            {['OUTBOUND', ...(isManager ? ['INBOUND'] : [])].map(t => (
              <button key={t} type="button" onClick={() => setOrderType(t)}
                className={`flex-1 py-2 text-xs font-bold uppercase tracking-wider rounded-md transition ${
                  orderType === t ? 'bg-white shadow text-slate-800' : 'text-slate-500'
                }`}>{t === 'OUTBOUND' ? 'Ship Out' : 'Receive In'}</button>
            ))}
          </div>

          {/* Info badges */}
          <div className="mb-5 p-3 bg-slate-50 rounded-lg border border-slate-100">
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">SQL Mechanism</p>
            {orderType === 'OUTBOUND' ? (
              <p className="text-xs text-slate-600">Uses <code className="bg-slate-200 px-1 py-0.5 rounded text-[10px] font-mono">PlaceOutboundOrder()</code> Stored Procedure with ACID Transaction</p>
            ) : (
              <p className="text-xs text-slate-600">Uses <code className="bg-slate-200 px-1 py-0.5 rounded text-[10px] font-mono">After_Inbound_OrderItem_Insert</code> Trigger to auto-update inventory</p>
            )}
          </div>

          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {orderType === 'OUTBOUND' ? 'Customer' : 'Supplier'}
              </label>
              <select required value={form.partner_id} onChange={e => setForm({...form, partner_id: e.target.value})}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none">
                <option value="">Select...</option>
                {(orderType === 'OUTBOUND' ? customers : suppliers).map(p => (
                  <option key={p.Cust_ID || p.Sup_ID} value={p.Cust_ID || p.Sup_ID}>{p.Name || p.Sup_Name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Product</label>
              <select required value={form.product_id} onChange={e => setForm({...form, product_id: e.target.value})}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none">
                <option value="">Select...</option>
                {products.map(p => <option key={p.Product_ID} value={p.Product_ID}>{p.Product_Name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Quantity</label>
              <input type="number" required min="1" value={form.quantity} onChange={e => setForm({...form, quantity: parseInt(e.target.value)})}
                className={`w-full px-3 py-2 text-sm border rounded-lg focus:ring-2 outline-none font-bold text-center ${
                  orderType === 'OUTBOUND' ? 'border-rose-200 bg-rose-50/50 text-rose-700 focus:ring-rose-500' : 'border-blue-200 bg-blue-50/50 text-blue-700 focus:ring-blue-500'
                }`} />
              {orderType === 'OUTBOUND' && <p className="text-[10px] text-rose-500 mt-1 text-center">Enter 5000+ to test trigger validation</p>}
            </div>
            <button type="submit" disabled={submitting}
              className={`w-full font-semibold py-2.5 rounded-lg text-sm text-white flex items-center justify-center gap-2 transition disabled:opacity-50 ${
                orderType === 'OUTBOUND' ? 'bg-rose-600 hover:bg-rose-700' : 'bg-blue-600 hover:bg-blue-700'
              }`}>
              {submitting ? 'Processing...' : <><Send size={15} /> Execute {orderType}</>}
            </button>
          </form>
        </div>
      </div>

      {/* Order History with expandable items */}
      <div className="xl:col-span-2">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h3 className="text-base font-bold text-slate-800">Order History</h3>
            <p className="text-xs text-slate-500">Click a row to expand and see Order Items (weak entity)</p>
          </div>
          <div className="divide-y divide-slate-100">
            {orders.length === 0 ? (
              <div className="p-8 text-center text-slate-400">No orders yet</div>
            ) : orders.map(o => (
              <div key={o.Order_ID}>
                <button onClick={() => setExpandedOrder(expandedOrder === o.Order_ID ? null : o.Order_ID)}
                  className="w-full flex items-center gap-4 px-5 py-3 hover:bg-slate-50 transition text-left text-sm">
                  {expandedOrder === o.Order_ID ? <ChevronDown size={15} className="text-slate-400" /> : <ChevronRight size={15} className="text-slate-400" />}
                  <span className="font-mono text-slate-400 w-12">#{o.Order_ID}</span>
                  <span className="text-slate-600 w-28">{new Date(o.Order_Date).toLocaleDateString()}</span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${o.Order_Type === 'INBOUND' ? 'bg-blue-50 text-blue-700' : 'bg-rose-50 text-rose-700'}`}>{o.Order_Type}</span>
                  <span className="flex-1 font-medium text-slate-700">{o.Customer_Name || o.Supplier_Name || '—'}</span>
                  <span className="font-semibold text-slate-800">₹{o.Total_Amount?.toFixed(2) ?? '0.00'}</span>
                </button>
                {/* Expanded items */}
                {expandedOrder === o.Order_ID && o.items?.length > 0 && (
                  <div className="bg-slate-50 px-5 py-3 border-t border-slate-100">
                    <table className="w-full text-xs">
                      <thead><tr className="text-slate-500 uppercase">
                        <th className="py-1 text-left font-semibold">Product</th>
                        <th className="py-1 text-right font-semibold">Qty</th>
                        <th className="py-1 text-right font-semibold">Price</th>
                        <th className="py-1 text-right font-semibold">Line Total</th>
                      </tr></thead>
                      <tbody>{o.items.map(it => (
                        <tr key={it.Item_ID} className="border-t border-slate-200/50">
                          <td className="py-1.5 font-medium text-slate-700">{it.Product_Name}</td>
                          <td className="py-1.5 text-right">{it.Quantity}</td>
                          <td className="py-1.5 text-right">₹{parseFloat(it.Price).toFixed(2)}</td>
                          <td className="py-1.5 text-right font-semibold">₹{(it.Quantity * parseFloat(it.Price)).toFixed(2)}</td>
                        </tr>
                      ))}</tbody>
                    </table>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
