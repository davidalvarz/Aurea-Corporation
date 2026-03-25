import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useDropzone } from 'react-dropzone';
import { X, Upload, Loader2, ImagePlus, MapPin, ChevronLeft } from 'lucide-react';
import api from '@/api/axios';
import toast from 'react-hot-toast';
import { useQueryClient } from 'react-query';
import { useLang } from '@/contexts/LanguageContext';

export default function CreatePostModal({ onClose }) {
  const queryClient   = useQueryClient();
  const { t }         = useLang();
  const [files,    setFiles]    = useState([]);
  const [previews, setPreviews] = useState([]);
  const [caption,  setCaption]  = useState('');
  const [location, setLocation] = useState('');
  const [step,     setStep]     = useState('upload');
  const [loading,  setLoading]  = useState(false);

  const onDrop = useCallback((accepted) => {
    if (!accepted.length) return;
    const limited = accepted.slice(0, 10);
    setFiles(limited);
    const ps = limited.map(f => ({
      url:  URL.createObjectURL(f),
      type: f.type,
      name: f.name,
    }));
    setPreviews(ps);
    setStep('edit');
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': ['.jpg','.jpeg','.png','.webp'], 'video/*': ['.mp4','.webm'] },
    maxSize: 50 * 1024 * 1024,
  });

  const removeFile = (i) => {
    const nf = files.filter((_,j) => j !== i);
    const np = previews.filter((_,j) => j !== i);
    setFiles(nf); setPreviews(np);
    if (nf.length === 0) setStep('upload');
  };

  const handleSubmit = async () => {
    if (!files.length) return;
    setLoading(true);
    try {
      const fd = new FormData();
      files.forEach(f => fd.append('media', f));
      if (caption.trim())  fd.append('caption',  caption.trim());
      if (location.trim()) fd.append('location', location.trim());
      await api.post('/posts', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Post shared!');
      queryClient.invalidateQueries('feed');
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create post.');
    } finally { setLoading(false); }
  };

  const [previewIdx, setPreviewIdx] = useState(0);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        style={{ background:'rgba(0,0,0,0.65)' }}
        onClick={e => e.target === e.currentTarget && onClose()}
      >
        <motion.div
          initial={{ scale:0.95, opacity:0 }} animate={{ scale:1, opacity:1 }}
          exit={{ scale:0.95, opacity:0 }}
          className="w-full max-w-lg rounded-xl overflow-hidden"
          style={{ background:'var(--surface)', maxHeight:'90dvh', display:'flex', flexDirection:'column' }}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 flex-shrink-0"
               style={{ borderBottom:'1px solid var(--border)' }}>
            <div className="flex items-center gap-2">
              {step === 'edit' && (
                <button onClick={() => setStep('upload')} style={{ color:'var(--text)' }}>
                  <ChevronLeft size={20} />
                </button>
              )}
              <h2 className="font-bold text-base" style={{ color:'var(--text)' }}>
                {step === 'upload' ? t('newPost') : t('share')}
              </h2>
            </div>
            <div className="flex items-center gap-3">
              {step === 'edit' && (
                <button onClick={handleSubmit} disabled={loading}
                  className="btn-brand text-sm px-4 py-1.5 flex items-center gap-1.5">
                  {loading ? <><Loader2 size={13} className="animate-spin"/>{t('share')}…</> : t('share')}
                </button>
              )}
              <button onClick={onClose} style={{ color:'var(--muted)' }}><X size={20}/></button>
            </div>
          </div>

          {/* Upload step */}
          {step === 'upload' && (
            <div {...getRootProps()}
              className="flex flex-col items-center justify-center min-h-72 cursor-pointer p-8 transition-all"
              style={{
                background: isDragActive ? 'rgba(0,149,246,0.05)' : 'var(--surface)',
                border: isDragActive ? '2px dashed #0095F6' : '2px dashed transparent',
              }}>
              <input {...getInputProps()} />
              <div className="w-16 h-16 rounded-full flex items-center justify-center mb-4"
                   style={{ background:'var(--border)' }}>
                <ImagePlus size={28} style={{ color:'var(--muted)' }} />
              </div>
              <p className="font-semibold text-base text-center mb-1" style={{ color:'var(--text)' }}>
                {isDragActive ? 'Drop files here' : t('dragPhotos')}
              </p>
              <p className="text-sm mb-4" style={{ color:'var(--muted)' }}>{t('orClickBrowse')}</p>
              <button type="button" className="btn-brand text-sm px-5 py-2">Select from computer</button>
              <p className="text-xs mt-3" style={{ color:'var(--muted)' }}>JPG, PNG, WebP, MP4, WebM · Max 50MB · Up to 10 files</p>
            </div>
          )}

          {/* Edit step */}
          {step === 'edit' && (
            <div className="flex flex-col overflow-hidden flex-1">
              {/* Preview */}
              <div className="relative flex-shrink-0" style={{ background:'#000', aspectRatio:'1/1', maxHeight:'320px' }}>
                {previews[previewIdx]?.type?.startsWith('video/') ? (
                  <video src={previews[previewIdx].url} controls className="w-full h-full object-contain"
                         style={{ maxHeight:'320px' }} />
                ) : (
                  <img src={previews[previewIdx]?.url} className="w-full h-full object-contain"
                       style={{ maxHeight:'320px' }} alt="" />
                )}
                {/* Multiple file dots */}
                {previews.length > 1 && (
                  <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
                    {previews.map((_,i) => (
                      <button key={i} onClick={() => setPreviewIdx(i)}
                        className="w-1.5 h-1.5 rounded-full transition-all"
                        style={{ background: i===previewIdx ? '#fff' : 'rgba(255,255,255,0.5)' }} />
                    ))}
                  </div>
                )}
              </div>

              {/* Thumbnails strip */}
              <div className="flex gap-2 p-3 overflow-x-auto no-scrollbar flex-shrink-0"
                   style={{ background:'var(--bg)', borderBottom:'1px solid var(--border)' }}>
                {previews.map((p,i) => (
                  <div key={i} className="relative flex-shrink-0 w-14 h-14 rounded-lg overflow-hidden cursor-pointer"
                       style={{ border: i===previewIdx ? '2px solid #0095F6' : '2px solid var(--border)' }}
                       onClick={() => setPreviewIdx(i)}>
                    {p.type.startsWith('video/')
                      ? <video src={p.url} className="w-full h-full object-cover" muted />
                      : <img src={p.url} className="w-full h-full object-cover" alt="" />
                    }
                    <button onClick={e => { e.stopPropagation(); removeFile(i); }}
                      className="absolute top-0.5 right-0.5 w-4 h-4 bg-black/70 text-white rounded-full flex items-center justify-center text-[10px] leading-none">×</button>
                  </div>
                ))}
                {/* Add more */}
                <div {...getRootProps()} className="flex-shrink-0 w-14 h-14 rounded-lg flex items-center justify-center cursor-pointer transition-colors"
                     style={{ border:'2px dashed var(--border)' }}>
                  <input {...getInputProps()} />
                  <Upload size={16} style={{ color:'var(--muted)' }} />
                </div>
              </div>

              {/* Caption & location */}
              <div className="flex-1 overflow-y-auto">
                <div className="px-4 pt-3">
                  <textarea value={caption} onChange={e => setCaption(e.target.value)}
                    maxLength={2200} rows={4}
                    placeholder={t('addComment')}
                    className="w-full bg-transparent text-sm resize-none outline-none leading-relaxed"
                    style={{ color:'var(--text)' }} />
                  <div className="flex justify-between items-center">
                    <span className="text-xs" style={{ color:'var(--muted)' }}>{2200-caption.length}</span>
                  </div>
                </div>
                <div className="divider-ig mx-4" />
                <div className="flex items-center gap-2 px-4 py-2.5">
                  <MapPin size={15} style={{ color:'var(--muted)' }} className="flex-shrink-0" />
                  <input type="text" value={location} onChange={e => setLocation(e.target.value)}
                    placeholder={t('addLocation')}
                    className="flex-1 bg-transparent text-sm outline-none"
                    style={{ color:'var(--text)' }} />
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
