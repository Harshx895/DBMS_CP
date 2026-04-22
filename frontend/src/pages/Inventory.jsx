import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useAuth } from '../AuthContext';
import { Search, Plus, X, AlertCircle, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const Inventory = () => {
  const { user } = useAuth();
  const [data, setData] = useState({ products: [], categories: [] });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  
  // Modal & Form State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({ product_name: '', price: '', category_id: '' });
  const [toast, setToast] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await axios.get('http://127.0.0.1:5000/api/inventory');
      setData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const showToast = (message, type) => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const handleAddProduct = async (e) => {
    e.preventDefault();
    try {
      await axios.post('http://127.0.0.1:5000/api/inventory', formData);
      setIsModalOpen(false);
      showToast('Product successfully added to catalog!', 'success');
      setFormData({ product_name: '', price: '', category_id: '' });
      fetchData(); // Refresh list live
    } catch (err) {
      showToast(err.response?.data?.error || 'Database rejection', 'error');
    }
  };

  // Modern Client-Side Filtering Request! (Blazing Fast)
  const filteredProducts = data.products.filter(p => 
    p.Product_Name.toLowerCase().includes(search.toLowerCase()) || 
    p.Cat_Name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 relative h-full">
      
      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div 
            initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 50 }}
            className={`fixed bottom-8 right-8 p-4 rounded-xl shadow-2xl flex items-center z-50 ${toast.type === 'success' ? 'bg-emerald-600' : 'bg-rose-600'} text-white font-semibold`}
          >
            {toast.type === 'success' ? <CheckCircle2 className="mr-2" /> : <AlertCircle className="mr-2" />}
            {toast.message}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex justify-between items-center bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
        
        {/* Live Search - Missing feature implemented! */}
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
          <input 
            type="text" placeholder="Live search catalog..." value={search} onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition"
          />
        </div>

        {user?.role === 'Manager' && (
          <button onClick={() => setIsModalOpen(true)} className="ml-4 flex items-center bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 px-4 rounded-xl shadow-lg shadow-indigo-500/30 transition">
            <Plus size={18} className="mr-2" /> Add SKU
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-slate-50 border-b border-slate-100">
            <tr className="text-xs uppercase tracking-wider text-slate-500 font-bold">
              <th className="p-5">Identifier</th>
              <th className="p-5">Item Definition</th>
              <th className="p-5">Classification</th>
              <th className="p-5 text-right">Unit Price</th>
              <th className="p-5 text-right">Threshold</th>
            </tr>
          </thead>
          <tbody className="text-sm">
            {loading ? (
              [1, 2, 3, 4].map(i => (
                <tr key={i} className="border-b border-slate-50">
                  <td className="p-5"><div className="h-4 bg-slate-100 rounded w-16 animate-pulse"></div></td>
                  <td className="p-5"><div className="h-4 bg-slate-100 rounded w-48 animate-pulse"></div></td>
                  <td className="p-5"><div className="h-6 bg-slate-100 rounded-full w-24 animate-pulse"></div></td>
                  <td className="p-5"></td><td className="p-5"></td>
                </tr>
              ))
            ) : filteredProducts.map(p => (
              <tr key={p.Product_ID} className="border-b border-slate-50 hover:bg-slate-50/50 transition">
                <td className="p-5 font-mono text-slate-400 text-xs">#{p.Product_ID.toString().padStart(4, '0')}</td>
                <td className="p-5 font-bold text-slate-800">{p.Product_Name}</td>
                <td className="p-5">
                  <span className="bg-indigo-50 text-indigo-700 border border-indigo-100 px-3 py-1 rounded-full text-xs font-bold">{p.Cat_Name}</span>
                </td>
                <td className="p-5 text-right font-medium text-slate-600">${parseFloat(p.Unit_Price).toFixed(2)}</td>
                <td className="p-5 text-right text-orange-500 font-bold">{p.Reorder_Lvl}</td>
              </tr>
            ))}
            {!loading && filteredProducts.length === 0 && (
              <tr><td colSpan="5" className="p-10 text-center text-slate-400 font-medium">No results matched your search.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Native App Slide-over Modal for Add Product */}
      <AnimatePresence>
        {isModalOpen && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40" onClick={() => setIsModalOpen(false)} />
            <motion.div initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 25, stiffness: 200 }} className="fixed top-0 right-0 h-full w-full max-w-md bg-white shadow-2xl z-50 p-8 flex flex-col">
              
              <div className="flex justify-between items-center mb-8">
                <h2 className="text-2xl font-bold text-slate-800">Add New Master SKU</h2>
                <button onClick={() => setIsModalOpen(false)} className="p-2 bg-slate-100 hover:bg-slate-200 rounded-full text-slate-500 transition"><X size={20} /></button>
              </div>

              <form onSubmit={handleAddProduct} className="flex-1 space-y-6">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">Item Name</label>
                  <input type="text" required value={formData.product_name} onChange={e => setFormData({...formData, product_name: e.target.value})} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="Enter name..." />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">Unit Value ($)</label>
                  <input type="number" required min="0.01" step="0.01" value={formData.price} onChange={e => setFormData({...formData, price: e.target.value})} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="0.00" />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">Assign Category</label>
                  <select required value={formData.category_id} onChange={e => setFormData({...formData, category_id: e.target.value})} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none">
                    <option value="" disabled>Select...</option>
                    {data.categories.map(c => <option key={c.Category_ID} value={c.Category_ID}>{c.Cat_Name}</option>)}
                  </select>
                </div>

                <div className="pt-6">
                  <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-4 rounded-xl shadow-lg transition">Save to Database</button>
                </div>
              </form>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Inventory;
