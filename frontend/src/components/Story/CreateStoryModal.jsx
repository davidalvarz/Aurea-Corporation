import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useDropzone } from 'react-dropzone';
import { X, Loader2, ImagePlus } from 'lucide-react';
import api from '@/api/axios';
import toast from 'react-hot-toast';
import { useQueryClient } from 'react-query';
import { useLang } from '@/contexts/LanguageContext';

export default function CreateStoryModal({ onClose }) {
  const queryClient = useQueryClient();
  const { t }       = useLang();
  const [file,    setFile]    = useState(null);
  const [preview, setPreview] = useState(null);
  const [caption, setCaption] = useState('');
  const [loading, setLoading] = useState(false);

  const onDrop = useCallback(([accepted]) => {
    if (!accepted) return;
    setFile(accepted);
    setPreview({ url: URL.createObjectURL(accepted), type: accepted.type });
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, maxFiles: 1,
    accept: { 'image/*': ['.jpg','.jpeg','.png','.webp'], 'video/*': ['.mp4','.webm'] },
    maxSize: 50 * 1024 * 1024,
  });

  const handleSubmit = async () => {
    if (!file) return;
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('media', file);
      if (caption.trim()) fd.append('caption', caption.trim());
      await api.post('/stories', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Story shared!');
      queryClient.invalidateQueries('stories');
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to share story.');
    } finally { setLoading(false); }
  };

  return (
    <AnimatePresence>
      <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        style={{ background:'rgba(0,0,0,0.7)' }}
        onClick={e => e.target === e.currentTarget && onClose()}>

        <motion.div initial={{ scale:0.95, opacity:0 }} animate={{ scale:1, opacity:1 }}
          exit={{ scale:0.95, opacity:0 }}
          className="w-full max-w-sm rounded-xl overflow-hidden"
          style={{ background:'var(--surface)' }}>

          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3"
               style={{ borderBottom:'1px solid var(--border)' }}>
            <h2 className="font-bold text-base" style={{ color:'var(--text)' }}>New Story</h2>
            <div className="flex items-center gap-3">
              {preview && (
                <button onClick={handleSubmit} disabled={loading}
                  className="btn-brand text-sm px-4 py-1.5 flex items-center gap-1.5">
                  {loading ? <><Loader2 size={13} className="animate-spin"/>Sharing…</> : 'Share'}
                </button>
              )}
              <button onClick={onClose} style={{ color:'var(--muted)' }}><X size={20}/></button>
            </div>
          </div>

          {/* Content */}
          {!preview ? (
            <div {...getRootProps()}
              className="flex flex-col items-center justify-center min-h-64 cursor-pointer p-8"
              style={{ background: isDragActive ? 'rgba(0,149,246,0.05)' : 'var(--surface)' }}>
              <input {...getInputProps()} />
              <div className="w-14 h-14 rounded-full flex items-center justify-center mb-3"
                   style={{ background:'var(--border)' }}>
                <ImagePlus size={24} style={{ color:'var(--muted)' }}/>
              </div>
              <p className="font-semibold text-sm" style={{ color:'var(--text)' }}>Add photo or video</p>
              <p className="text-xs mt-1" style={{ color:'var(--muted)' }}>Disappears after 24 hours</p>
            </div>
          ) : (
            <div>
              <div className="relative" style={{ aspectRatio:'9/16', maxHeight:'400px', background:'#000' }}>
                {preview.type.startsWith('video/')
                  ? <video src={preview.url} controls className="w-full h-full object-contain" />
                  : <img src={preview.url} className="w-full h-full object-cover" alt="" />
                }
                <button onClick={() => { setFile(null); setPreview(null); }}
                  className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 flex items-center justify-center">
                  <X size={14} className="text-white"/>
                </button>
              </div>
              <div className="px-4 py-3" style={{ borderTop:'1px solid var(--border)' }}>
                <input value={caption} onChange={e => setCaption(e.target.value)}
                  className="w-full bg-transparent text-sm outline-none"
                  style={{ color:'var(--text)' }}
                  placeholder="Add a caption..." maxLength={200} />
              </div>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
