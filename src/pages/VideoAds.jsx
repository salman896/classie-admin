import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Film,
  Image as ImageIcon,
  LoaderCircle,
  Play,
  Plus,
  Search,
  Star,
  Edit3,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { videoAdService } from '../services/videoAdService';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
const PAGE_SIZE = 20;
const MAX_VIDEO_SIZE = 100 * 1024 * 1024;
const ALLOWED_VIDEO_EXTENSIONS = ['mp4', 'mov', 'm4v'];

const formatMediaUrl = (url) => {
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;
  return `${API_BASE_URL.replace(/\/$/, '')}${url.startsWith('/') ? '' : '/'}${url}`;
};

const getErrorMessage = (value) => {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return value.map(getErrorMessage).filter(Boolean).join(' ');
  if (value && typeof value === 'object') {
    return Object.entries(value)
      .map(([field, messages]) => `${field}: ${getErrorMessage(messages)}`)
      .filter((message) => !message.endsWith(': '))
      .join(' ');
  }
  return '';
};

const responseItems = (response) => {
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.results)) return response.data.results;
  if (Array.isArray(response?.results)) return response.results;
  return [];
};

const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
};

function StatusBadge({ active }) {
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
      active
        ? 'bg-emerald-50 text-emerald-700 border-emerald-200/60'
        : 'bg-slate-100 text-slate-600 border-slate-200'
    }`}>
      {active ? 'Active' : 'Inactive'}
    </span>
  );
}

function VideoPreviewDialog({ ad, onClose }) {
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={`Video preview${ad.title ? `: ${ad.title}` : ''}`}
        className="w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 p-4 sm:p-5">
          <div className="min-w-0">
            <h3 className="truncate text-base font-bold text-slate-900">{ad.title || 'Video ad preview'}</h3>
            {ad.description && <p className="mt-1 text-sm text-slate-500">{ad.description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            <X size={18} />
          </button>
        </div>
        <div className="bg-black">
          {ad.video_url ? (
            <video
              className="max-h-[70vh] w-full"
              src={formatMediaUrl(ad.video_url)}
              poster={formatMediaUrl(ad.thumbnail_url) || undefined}
              controls
              playsInline
              preload="metadata"
            >
              Your browser does not support video playback.
            </video>
          ) : (
            <div className="flex aspect-video items-center justify-center text-sm text-white/70">
              Video preview is unavailable.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function DeleteVideoAdDialog({ ad, busy, onClose, onConfirm }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <section role="dialog" aria-modal="true" aria-labelledby="delete-ad-title" className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 id="delete-ad-title" className="text-base font-bold text-slate-900">Delete video ad?</h3>
            <p className="mt-1 text-sm text-slate-600">
              <span className="font-semibold">{ad.title || 'Untitled video ad'}</span>
            </p>
          </div>
          <button type="button" onClick={onClose} disabled={busy} aria-label="Close delete dialog" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50">
            <X size={17} />
          </button>
        </div>
        <p className="mt-4 text-xs leading-relaxed text-slate-500">
          Deactivating hides the ad while keeping its video and thumbnail. Permanent deletion removes the ad and its files and cannot be undone.
        </p>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} disabled={busy} className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
            Cancel
          </button>
          <button type="button" onClick={() => onConfirm(false)} disabled={busy} className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-800 hover:bg-amber-100 disabled:opacity-50">
            {busy ? 'Working...' : 'Deactivate ad'}
          </button>
          <button type="button" onClick={() => onConfirm(true)} disabled={busy} className="rounded-xl bg-rose-600 px-3.5 py-2.5 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50">
            Permanently delete
          </button>
        </div>
      </section>
    </div>
  );
}

export default function VideoAds() {
  const [ads, setAds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('');
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [currentView, setCurrentView] = useState('list');
  const [previewAd, setPreviewAd] = useState(null);
  const [editingAd, setEditingAd] = useState(null);
  const [deleteAd, setDeleteAd] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState(null);
  const [videoFile, setVideoFile] = useState(null);
  const [thumbnailFile, setThumbnailFile] = useState(null);
  const [removeThumbnail, setRemoveThumbnail] = useState(false);
  const videoPreviewRef = useRef(null);
  const thumbnailPreviewRef = useRef(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isPrimary, setIsPrimary] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadError, setUploadError] = useState('');

  useEffect(() => {
    let isCurrentRequest = true;

    const loadAds = async () => {
      try {
        const response = await videoAdService.getVideoAds({
          page,
          page_size: PAGE_SIZE,
          search,
          is_active: activeFilter,
        });
        if (!isCurrentRequest) return;
        if (response?.result === 'failure') {
          throw new Error(getErrorMessage(response.errors) || response.message || 'Unable to load video ads.');
        }
        setAds(responseItems(response));
        setTotalCount(Number(response?.count ?? response?.data?.count ?? 0));
        setTotalPages(Math.max(1, Number(response?.total_pages ?? response?.data?.total_pages ?? 1)));
        setError('');
      } catch (requestError) {
        if (!isCurrentRequest) return;
        setAds([]);
        setError(getErrorMessage(requestError.response?.data?.errors) ||
          getErrorMessage(requestError.response?.data?.message) ||
          requestError.message ||
          'Unable to load video ads. Please try again.');
      } finally {
        if (isCurrentRequest) setLoading(false);
      }
    };

    loadAds();
    return () => {
      isCurrentRequest = false;
    };
  }, [page, search, activeFilter, reloadKey]);

  useEffect(() => {
    if (!videoFile || !videoPreviewRef.current) return undefined;
    const previewUrl = URL.createObjectURL(videoFile);
    videoPreviewRef.current.src = previewUrl;
    videoPreviewRef.current.load();
    return () => URL.revokeObjectURL(previewUrl);
  }, [videoFile]);

  useEffect(() => {
    if (!thumbnailFile || !thumbnailPreviewRef.current) return undefined;
    const previewUrl = URL.createObjectURL(thumbnailFile);
    thumbnailPreviewRef.current.src = previewUrl;
    return () => URL.revokeObjectURL(previewUrl);
  }, [thumbnailFile]);

  const showToast = (message, isError = false) => {
    setToast({ message, isError });
    window.setTimeout(() => setToast(null), 3500);
  };

  const resetForm = () => {
    setEditingAd(null);
    setVideoFile(null);
    setThumbnailFile(null);
    setRemoveThumbnail(false);
    setTitle('');
    setDescription('');
    setIsPrimary(false);
    setIsActive(true);
    setUploadError('');
  };

  const handleVideoChange = (event) => {
    const file = event.target.files?.[0] || null;
    setUploadError('');
    if (!file) {
      setVideoFile(null);
      return;
    }
    const extension = file.name.split('.').pop()?.toLowerCase();
    if (!ALLOWED_VIDEO_EXTENSIONS.includes(extension)) {
      setUploadError('Choose an MP4, MOV, or M4V video file.');
      setVideoFile(null);
      event.target.value = '';
      return;
    }
    if (file.size > MAX_VIDEO_SIZE) {
      setUploadError('Video file must be 100 MB or smaller.');
      setVideoFile(null);
      event.target.value = '';
      return;
    }
    setVideoFile(file);
  };

  const handleThumbnailChange = (event) => {
    const file = event.target.files?.[0] || null;
    setUploadError('');
    if (file && !file.type.startsWith('image/')) {
      setUploadError('Choose a valid image file for the thumbnail.');
      setThumbnailFile(null);
      event.target.value = '';
      return;
    }
    if (file) setRemoveThumbnail(false);
    setThumbnailFile(file);
  };

  const startEdit = (ad) => {
    setEditingAd(ad);
    setVideoFile(null);
    setThumbnailFile(null);
    setRemoveThumbnail(false);
    setTitle(ad.title || '');
    setDescription(ad.description || '');
    setIsPrimary(Boolean(ad.is_primary));
    setIsActive(Boolean(ad.is_active));
    setUploadError('');
    setCurrentView('form');
  };

  const handleSearch = (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    const nextSearch = searchInput.trim();
    if (page === 1 && search === nextSearch) {
      setReloadKey((current) => current + 1);
      return;
    }
    setPage(1);
    setSearch(nextSearch);
  };

  const handleFilterChange = (event) => {
    setLoading(true);
    setError('');
    if (page === 1 && activeFilter === event.target.value) {
      setReloadKey((current) => current + 1);
      return;
    }
    setPage(1);
    setActiveFilter(event.target.value);
  };

  const reloadList = () => {
    setLoading(true);
    setError('');
    if (page === 1) {
      setReloadKey((current) => current + 1);
    } else {
      setPage(1);
    }
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setUploadError('');
    if (!editingAd && !videoFile) {
      setUploadError('Select a video file to continue.');
      return;
    }
    if (videoFile && videoFile.size > MAX_VIDEO_SIZE) {
      setUploadError('Video file must be 100 MB or smaller.');
      return;
    }
    if (videoFile) {
      const extension = videoFile.name.split('.').pop()?.toLowerCase();
      if (!ALLOWED_VIDEO_EXTENSIONS.includes(extension)) {
        setUploadError('Choose an MP4, MOV, or M4V video file.');
        return;
      }
    }

    const formData = new FormData();
    if (videoFile) formData.append('video_file', videoFile);
    formData.append('title', title.trim());
    formData.append('description', description.trim());
    formData.append('is_primary', String(isPrimary));
    formData.append('is_active', String(isActive));
    if (thumbnailFile) formData.append('thumbnail', thumbnailFile);
    else if (editingAd && removeThumbnail) formData.append('remove_thumbnail', 'true');

    try {
      setSaving(true);
      const response = editingAd
        ? await videoAdService.updateVideoAd(editingAd.uid, formData)
        : await videoAdService.createVideoAd(formData);
      if (response?.result === 'failure') {
        throw new Error(getErrorMessage(response.errors) || response.message || `Video ad could not be ${editingAd ? 'updated' : 'created'}.`);
      }
      showToast(response?.message || `Video ad ${editingAd ? 'updated' : 'created'} successfully.`);
      resetForm();
      setCurrentView('list');
      reloadList();
    } catch (requestError) {
      setUploadError(getErrorMessage(requestError.response?.data?.errors) ||
        getErrorMessage(requestError.response?.data?.message) ||
        requestError.message ||
        'Unable to create video ad.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (force) => {
    if (!deleteAd) return;
    try {
      setDeleting(true);
      const response = await videoAdService.deleteVideoAd(deleteAd.uid, force);
      if (response?.result === 'failure') {
        throw new Error(getErrorMessage(response.errors) || response.message || 'Video ad could not be deleted.');
      }
      showToast(response?.message || (force ? 'Video ad permanently deleted.' : 'Video ad deactivated.'));
      setDeleteAd(null);
      reloadList();
    } catch (requestError) {
      showToast(
        getErrorMessage(requestError.response?.data?.errors) ||
        getErrorMessage(requestError.response?.data?.message) ||
        requestError.message ||
        'Unable to delete video ad.',
        true
      );
    } finally {
      setDeleting(false);
    }
  };

  const startCreate = () => {
    resetForm();
    setCurrentView('form');
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div className={`flex items-center gap-2 rounded-xl border p-3.5 text-sm font-semibold ${
          toast.isError
            ? 'border-rose-200 bg-rose-50 text-rose-800'
            : 'border-emerald-200 bg-emerald-50 text-emerald-800'
        }`}>
          {toast.isError ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
          {toast.message}
        </div>
      )}

      {currentView === 'list' ? (
        <>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-slate-900">Video Ads</h2>
              <p className="mt-1 text-sm text-slate-500">Upload and manage the video ads shown to customers.</p>
            </div>
            <button
              type="button"
              onClick={startCreate}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#9d71c7] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#8a5bb8]"
            >
              <Plus size={16} />
              Add Video Ad
            </button>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <form onSubmit={handleSearch} className="flex flex-1 items-center gap-2">
              <div className="relative w-full max-w-md">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Search title or description..."
                  aria-label="Search video ads"
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-[#9d71c7] focus:outline-none focus:ring-2 focus:ring-[#9d71c7]/20"
                />
              </div>
              <button type="submit" className="rounded-xl bg-slate-100 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-200">
                Search
              </button>
            </form>
            <select
              value={activeFilter}
              onChange={handleFilterChange}
              aria-label="Filter video ads by active status"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-800 focus:border-[#9d71c7] focus:outline-none"
            >
              <option value="">All statuses</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </div>

          {error && (
            <div role="alert" className="flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 sm:flex-row sm:items-center sm:justify-between">
              <span className="flex items-center gap-2"><AlertCircle size={16} />{error}</span>
              <button type="button" onClick={() => { setLoading(true); setError(''); setReloadKey((current) => current + 1); }} className="font-bold underline">Try again</button>
            </div>
          )}

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="px-5 py-3.5">Video Ad</th>
                    <th className="px-5 py-3.5">Preview</th>
                    <th className="px-5 py-3.5">Primary</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5">Created</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr><td colSpan="6" className="py-12 text-center font-medium text-slate-400">
                      <span className="inline-flex items-center gap-2"><LoaderCircle size={16} className="animate-spin" />Loading video ads...</span>
                    </td></tr>
                  ) : ads.length === 0 ? (
                    <tr><td colSpan="6" className="py-12 text-center font-medium text-slate-400">
                      {error ? 'Video ads could not be loaded.' : 'No video ads found. Add your first video ad to get started.'}
                    </td></tr>
                  ) : ads.map((ad) => (
                    <tr key={ad.uid} className="align-middle transition-colors hover:bg-slate-50/70">
                      <td className="max-w-sm px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          {ad.thumbnail_url ? (
                            <img
                              src={formatMediaUrl(ad.thumbnail_url)}
                              alt={ad.title ? `${ad.title} thumbnail` : 'Video thumbnail'}
                              className="h-12 w-20 shrink-0 rounded-lg border border-slate-200 bg-slate-100 object-cover"
                            />
                          ) : (
                            <div className="flex h-12 w-20 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-100 text-slate-400" aria-label="No thumbnail">
                              <ImageIcon size={18} />
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="truncate font-bold text-slate-900">{ad.title || 'Untitled video ad'}</div>
                            <div className="mt-0.5 line-clamp-2 text-[11px] text-slate-500">{ad.description || 'No description'}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <button
                          type="button"
                          onClick={() => setPreviewAd(ad)}
                          disabled={!ad.video_url}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 font-bold text-slate-700 transition hover:border-[#9d71c7]/40 hover:bg-[#f6effc] hover:text-[#6f4798] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <Play size={13} /> Preview
                        </button>
                      </td>
                      <td className="px-5 py-3.5">
                        {ad.is_primary ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-700">
                            <Star size={11} className="fill-current" /> Primary
                          </span>
                        ) : <span className="text-slate-400">—</span>}
                      </td>
                      <td className="px-5 py-3.5"><StatusBadge active={Boolean(ad.is_active)} /></td>
                      <td className="whitespace-nowrap px-5 py-3.5 font-medium text-slate-600">{formatDate(ad.created_at)}</td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => startEdit(ad)}
                            title="Edit video ad"
                            aria-label={`Edit ${ad.title || 'video ad'}`}
                            className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteAd(ad)}
                            title="Delete video ad"
                            aria-label={`Delete ${ad.title || 'video ad'}`}
                            className="rounded-lg border border-transparent p-2 text-slate-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs font-medium text-slate-500">
                {totalCount ? `${totalCount} video ad${totalCount === 1 ? '' : 's'}` : 'No results'}
                {totalPages > 1 ? ` · Page ${page} of ${totalPages}` : ''}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => { setLoading(true); setError(''); setPage((current) => Math.max(1, current - 1)); }}
                  disabled={page <= 1 || loading}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() => { setLoading(true); setError(''); setPage((current) => Math.min(totalPages, current + 1)); }}
                  disabled={page >= totalPages || loading}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="mx-auto max-w-4xl space-y-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                resetForm();
                setCurrentView('list');
              }}
              className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 hover:bg-slate-50"
              aria-label="Back to video ads"
            >
              <ArrowLeft size={17} />
            </button>
            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-slate-900">{editingAd ? 'Edit Video Ad' : 'Add Video Ad'}</h2>
              <p className="mt-1 text-sm text-slate-500">
                {editingAd ? 'Update ad details or replace the video and thumbnail.' : 'Upload a video and configure its display status.'}
              </p>
            </div>
          </div>

          <form onSubmit={handleSave} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-7">
            {uploadError && (
              <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm font-medium text-rose-800">
                <AlertCircle size={17} className="mt-0.5 shrink-0" />
                <span>{uploadError}</span>
              </div>
            )}

            <div>
              <label htmlFor="ad-video" className="mb-1.5 block text-xs font-bold text-slate-700">
                Video file {editingAd ? '(optional replacement)' : <span className="text-rose-500">*</span>}
              </label>
              <label htmlFor="ad-video" className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-5 py-7 text-center transition hover:border-[#9d71c7] hover:bg-[#f6effc]/50">
                <Upload size={23} className="mb-2 text-[#9d71c7]" />
                <span className="text-sm font-bold text-slate-700">
                  {videoFile?.name || (editingAd ? 'Choose a replacement video (optional)' : 'Choose a video to upload')}
                </span>
                {editingAd && !videoFile && (
                  <span className="mt-1 max-w-full truncate text-xs text-slate-500">
                    Current: {editingAd.video_url?.split('/').pop() || 'existing video will be retained'}
                  </span>
                )}
                <span className="mt-1 text-xs text-slate-500">MP4, MOV, or M4V · Maximum 100 MB</span>
                <input
                  id="ad-video"
                  type="file"
                  accept=".mp4,.mov,.m4v,video/mp4,video/quicktime"
                  required={!editingAd}
                  onChange={handleVideoChange}
                  className="sr-only"
                />
              </label>
              {(videoFile || editingAd?.video_url) && (
                <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-black">
                  <video
                    ref={videoPreviewRef}
                    src={videoFile ? undefined : formatMediaUrl(editingAd?.video_url)}
                    poster={!videoFile && editingAd?.thumbnail_url ? formatMediaUrl(editingAd.thumbnail_url) : undefined}
                    className="max-h-80 w-full"
                    controls
                    playsInline
                    preload="metadata"
                  >
                    Your browser does not support video playback.
                  </video>
                </div>
              )}
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label htmlFor="ad-title" className="mb-1.5 block text-xs font-bold text-slate-700">Title</label>
                <input
                  id="ad-title"
                  type="text"
                  maxLength={200}
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="e.g. Classie Period Care Ad"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#9d71c7] focus:outline-none focus:ring-2 focus:ring-[#9d71c7]/20"
                />
              </div>
              <div>
                <label htmlFor="ad-thumbnail" className="mb-1.5 block text-xs font-bold text-slate-700">Thumbnail (optional)</label>
                <input
                  id="ad-thumbnail"
                  type="file"
                  accept="image/*"
                  onChange={handleThumbnailChange}
                  className="block w-full cursor-pointer rounded-xl border border-slate-300 bg-white text-xs text-slate-600 file:mr-3 file:border-0 file:bg-slate-100 file:px-3 file:py-2.5 file:font-bold file:text-slate-700 hover:file:bg-slate-200"
                />
                {thumbnailFile && (
                  <img ref={thumbnailPreviewRef} alt="Selected thumbnail preview" className="mt-3 h-28 w-48 rounded-lg border border-slate-200 object-cover" />
                )}
                {!thumbnailFile && editingAd?.thumbnail_url && !removeThumbnail && (
                  <div className="mt-3 flex flex-wrap items-end gap-3">
                    <img src={formatMediaUrl(editingAd.thumbnail_url)} alt="Current video ad thumbnail" className="h-28 w-48 rounded-lg border border-slate-200 object-cover" />
                    <button
                      type="button"
                      onClick={() => setRemoveThumbnail(true)}
                      className="mb-1 text-xs font-bold text-rose-600 hover:text-rose-700"
                    >
                      Remove current thumbnail
                    </button>
                  </div>
                )}
                {removeThumbnail && (
                  <div className="mt-2 flex items-center gap-2 text-xs text-slate-600">
                    <span>Current thumbnail will be removed.</span>
                    <button type="button" onClick={() => setRemoveThumbnail(false)} className="font-bold text-[#6f4798] hover:underline">
                      Undo
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="ad-description" className="mb-1.5 block text-xs font-bold text-slate-700">Description</label>
              <textarea
                id="ad-description"
                rows={4}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Add a short description for this video ad..."
                className="w-full resize-y rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#9d71c7] focus:outline-none focus:ring-2 focus:ring-[#9d71c7]/20"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-4 hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={isPrimary}
                  onChange={(event) => setIsPrimary(event.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#9d71c7]"
                />
                <span>
                  <span className="block text-sm font-bold text-slate-800">Primary Ad</span>
                  <span className="mt-0.5 block text-xs text-slate-500">Set this as the featured video ad.</span>
                </span>
              </label>
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-4 hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(event) => setIsActive(event.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#9d71c7]"
                />
                <span>
                  <span className="block text-sm font-bold text-slate-800">Active</span>
                  <span className="mt-0.5 block text-xs text-slate-500">Make this ad available to customers.</span>
                </span>
              </label>
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  setCurrentView('list');
                }}
                disabled={saving}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#9d71c7] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#8a5bb8] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving
                  ? <><LoaderCircle size={15} className="animate-spin" /> {editingAd ? 'Saving...' : 'Uploading...'}</>
                  : <><Film size={15} /> {editingAd ? 'Save Changes' : 'Create Video Ad'}</>}
              </button>
            </div>
          </form>
        </div>
      )}

      {previewAd && <VideoPreviewDialog ad={previewAd} onClose={() => setPreviewAd(null)} />}
      {deleteAd && (
        <DeleteVideoAdDialog
          ad={deleteAd}
          busy={deleting}
          onClose={() => setDeleteAd(null)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
}
