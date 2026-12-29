import React, { useEffect, useState } from 'react';
import { BarChart3, Calendar, RefreshCw, IndianRupee, ShoppingBag, XCircle } from 'lucide-react';
import apiClient from '../services/apiClient';

export default function SalesReport() {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchReport = async (s = startDate, e = endDate) => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (s) params.start_date = s;
      if (e) params.end_date = e;
      const res = await apiClient.get('/api/admin/sales-report/', { params });
      setReport(res.data?.data || null);
    } catch (err) {
      setError(err.response?.data?.errors || 'Failed to load sales report.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, []);

  const summary = report?.summary || {};
  const payment = report?.payment_breakdown || {};
  const daily = report?.daily_breakdown || [];

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-end gap-4">
        <div>
          <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Start Date</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">End Date</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
        </div>
        <button
          onClick={() => fetchReport(startDate, endDate)}
          className="px-4 py-2 rounded-xl bg-[#9d71c7] text-white text-xs font-semibold hover:bg-[#8558b0] flex items-center gap-1.5 cursor-pointer"
        >
          <Calendar size={14} /> Apply Filter
        </button>
        <button
          onClick={() => {
            setStartDate('');
            setEndDate('');
            fetchReport('', '');
          }}
          className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw size={14} /> Reset
        </button>
      </div>

      {error && <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs">{error}</div>}

      {loading ? (
        <div className="text-sm text-slate-500 py-8 text-center">Loading sales report...</div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                <ShoppingBag size={14} className="text-[#9d71c7]" /> Total Orders
              </div>
              <div className="text-2xl font-bold text-slate-900 mt-1">{summary.total_orders ?? 0}</div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                <IndianRupee size={14} className="text-emerald-600" /> Net Revenue
              </div>
              <div className="text-2xl font-bold text-emerald-700 mt-1">₹{summary.net_revenue ?? '0.00'}</div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                <BarChart3 size={14} className="text-amber-600" /> Total Discount
              </div>
              <div className="text-2xl font-bold text-slate-900 mt-1">₹{summary.total_discount ?? '0.00'}</div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                <XCircle size={14} className="text-rose-500" /> Cancelled ({summary.cancelled_orders ?? 0})
              </div>
              <div className="text-2xl font-bold text-rose-600 mt-1">₹{summary.cancelled_amount ?? '0.00'}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold text-slate-500">COD Orders</div>
                <div className="text-lg font-bold text-slate-900">{payment.cod_orders ?? 0} orders</div>
              </div>
              <div className="text-lg font-bold text-slate-800">₹{payment.cod_amount ?? '0.00'}</div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold text-slate-500">Online / UPI Orders</div>
                <div className="text-lg font-bold text-slate-900">{payment.online_orders ?? 0} orders</div>
              </div>
              <div className="text-lg font-bold text-emerald-700">₹{payment.online_amount ?? '0.00'}</div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 text-sm font-bold text-slate-800">
              Daily Sales Breakdown
            </div>
            {daily.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">No sales data for the selected range.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 uppercase">
                    <tr>
                      <th className="px-5 py-3">Date</th>
                      <th className="px-5 py-3">Orders</th>
                      <th className="px-5 py-3">Discount</th>
                      <th className="px-5 py-3">Net Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {daily.map((row) => (
                      <tr key={row.date} className="hover:bg-slate-50/60">
                        <td className="px-5 py-3 font-medium text-slate-800">{row.date}</td>
                        <td className="px-5 py-3 text-slate-600">{row.orders}</td>
                        <td className="px-5 py-3 text-slate-600">₹{row.discount}</td>
                        <td className="px-5 py-3 font-bold text-emerald-700">₹{row.revenue}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
