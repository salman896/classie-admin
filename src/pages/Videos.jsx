import React, { useEffect, useState } from 'react';
import { Video, Plus, Trash2, Edit2, ToggleLeft, ToggleRight, X, ExternalLink } from 'lucide-react';
import apiClient from '../services/apiClient';

export default function Videos() {
  const [videos, setVideos] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingVideo, setEditingVideo] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    title: '',
    description: '',
    video_type: 'onboarding_guide',
    video_url: '',
    product_uid: '',
    priority: 0,
    is_active: true,
    video_file: null,
  });

  const fetchVideos = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/api/admin/videos/');
      setVideos(res.data?.data || []);
    } catch (err) {
      setError(err.response?.data?.errors || 'Failed to load videos.');
    } finally {
      setLoading(false);
    }
  };

  const fetchProducts = async () => {
    try {
      const res = await apiClient.get('/api/catalogue/products/');
      setProducts(res.data?.data || res.data?.results || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    fetchVideos();
    fetchProducts();
  }, []);

  const openCreate = () => {
    setEditingVideo(null);
    setForm({
      title: '',
      description: '',
      video_type: 'onboarding_guide',
      video_url: '',
      product_uid: '',
      priority: 0,
      is_active: true,
      video_file: null,
    });
    setError('');
    setModalOpen(true);
  };

  const openEdit = (v) => {
    setEditingVideo(v);
    setForm({
      title: v.title || '',
      description: v.description || '',
      video_type: v.video_type || 'onboarding_guide',
      video_url: v.external_video_url || '',
      product_uid: v.product?.uid || '',
      priority: v.priority || 0,
      is_active: v.is_active ?? true,
      video_file: null,
    });
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('title', form.title);
      fd.append('description', form.description);
      fd.append('video_type', form.video_type);
      fd.append('priority', String(form.priority || 0));
      fd.append('is_active', String(form.is_active));
      if (form.video_url) fd.append('video_url', form.video_url);
      if (form.video_file) fd.append('video_file', form.video_file);
      if (form.video_type === 'product_ad') {
        fd.append('product_uid', form.product_uid);
      }

      if (editingVideo) {
        await apiClient.patch(`/api/admin/videos/${editingVideo.uid}/`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } else {
        await apiClient.post('/api/admin/videos/', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }
      setModalOpen(false);
      fetchVideos();
    } catch (err) {
      setError(err.response?.data?.errors || 'Failed to save video.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (v) => {
    try {
      await apiClient.patch(`/api/admin/videos/${v.uid}/`, { is_active: !v.is_active });
      fetchVideos();
    } catch {
      // ignore
    }
  };

  const handleDelete = async (uid) => {
    if (!window.confirm('Delete this video?')) return;
    try {
      await apiClient.delete(`/api/admin/videos/${uid}/`);
      fetchVideos();
    } catch {
      // ignore
    }
  };

  const filtered = filterType === 'all' ? videos : videos.filter((v) => v.video_type === filterType);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          {['all', 'onboarding_guide', 'product_ad'].map((t) => (
            <button
              key={t}
              onClick={() => setFilterType(t)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                filterType === t
                  ? 'bg-[#9d71c7] text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {t === 'all' ? 'All Videos' : t === 'onboarding_guide' ? 'Onboarding Guide' : 'Product Ads'}
            </button>
          ))}
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#9d71c7] text-white text-xs font-semibold hover:bg-[#8558b0] cursor-pointer"
        >
          <Plus size={15} /> Add Video
        </button>
      </div>

      {loading ? (
        <div className="text-sm text-slate-500 py-8 text-center">Loading videos...</div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          No videos found. Click "Add Video" to upload an onboarding guide or product ad.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((v) => (
            <div key={v.uid} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs flex flex-col">
              <div className="aspect-video bg-slate-900 relative">
                {v.video_url ? (
                  <video src={v.video_url} controls className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs">No video</div>
                )}
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      v.video_type === 'onboarding_guide'
                        ? 'bg-purple-50 text-purple-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}>
                      {v.video_type === 'onboarding_guide' ? 'Onboarding Guide' : 'Product Ad'}
                    </span>
                    <button onClick={() => handleToggleActive(v)} className="text-slate-500 hover:text-slate-800 cursor-pointer" title="Toggle Active">
                      {v.is_active ? <ToggleRight size={20} className="text-emerald-600" /> : <ToggleLeft size={20} />}
                    </button>
                  </div>
                  <h3 className="text-sm font-bold text-slate-800">{v.title}</h3>
                  {v.description && <p className="text-xs text-slate-500 mt-1 line-clamp-2">{v.description}</p>}
                  {v.product && (
                    <div className="mt-2 text-xs text-[#6f4798] font-medium flex items-center gap-1">
                      <ExternalLink size={12} /> {v.product.name}
                    </div>
                  )}
                </div>
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <button onClick={() => openEdit(v)} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer">
                    <Edit2 size={14} />
                  </button>
                  <button onClick={() => handleDelete(v.uid)} className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <Video size={18} className="text-[#9d71c7]" />
                {editingVideo ? 'Edit Video' : 'Add New Video'}
              </h2>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X size={18} />
              </button>
            </div>
            {error && <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs">{error}</div>}
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Title *</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Video Type *</label>
                <select
                  value={form.video_type}
                  onChange={(e) => setForm({ ...form, video_type: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                >
                  <option value="onboarding_guide">Onboarding Guide (First-time Users)</option>
                  <option value="product_ad">Product Ad (Returning Users)</option>
                </select>
              </div>
              {form.video_type === 'product_ad' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Linked Product *</label>
                  <select
                    required
                    value={form.product_uid}
                    onChange={(e) => setForm({ ...form, product_uid: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  >
                    <option value="">Select a product...</option>
                    {products.map((p) => (
                      <option key={p.uid} value={p.uid}>{p.name}</option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Upload Video File (MP4/WebM)</label>
                <input
                  type="file"
                  accept="video/*"
                  onChange={(e) => setForm({ ...form, video_file: e.target.files?.[0] || null })}
                  className="w-full text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Or External Video URL</label>
                <input
                  type="url"
                  value={form.video_url}
                  onChange={(e) => setForm({ ...form, video_url: e.target.value })}
                  placeholder="https://..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold cursor-pointer">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-[#9d71c7] text-white text-xs font-semibold cursor-pointer">
                  {saving ? 'Saving...' : 'Save Video'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
