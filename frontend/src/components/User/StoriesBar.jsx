import { useState } from 'react';
import { useQuery, useQueryClient } from 'react-query';
import api from '@/api/axios';
import { useAuthStore } from '@/contexts/authStore';
import { useLang } from '@/contexts/LanguageContext';
import { Plus, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import CreateStoryModal from '@/components/Story/CreateStoryModal';

// ── Story Viewer ─────────────────────────────────────────────
function StoryViewer({ storyGroups, initialIndex, onClose }) {
  const [groupIdx, setGroupIdx] = useState(initialIndex);
  const [storyIdx, setStoryIdx] = useState(0);
  const [progress, setProgress] = useState(0);

  const group   = storyGroups[groupIdx];
  const stories = group?.stories || [];
  const story   = stories[storyIdx];

  const goNext = () => {
    if (storyIdx < stories.length - 1) {
      setStoryIdx(i => i + 1);
      setProgress(0);
    } else if (groupIdx < storyGroups.length - 1) {
      setGroupIdx(i => i + 1);
      setStoryIdx(0);
      setProgress(0);
    } else {
      onClose();
    }
  };

  const goPrev = () => {
    if (storyIdx > 0) { setStoryIdx(i => i - 1); setProgress(0); }
    else if (groupIdx > 0) { setGroupIdx(i => i - 1); setStoryIdx(0); setProgress(0); }
  };

  // Mark as viewed
  if (story?.id) {
    api.post(`/stories/${story.id}/view`).catch(() => {});
  }

  return (
    <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center"
      style={{ background:'rgba(0,0,0,0.95)' }}>

      {/* Close */}
      <button onClick={onClose} className="absolute top-4 right-4 z-10 text-white">
        <X size={28} />
      </button>

      {/* Story card */}
      <div className="relative w-full max-w-sm mx-auto" style={{ aspectRatio:'9/16', maxHeight:'90dvh' }}>
        {/* Progress bars */}
        <div className="absolute top-3 left-3 right-3 flex gap-1 z-10">
          {stories.map((_,i) => (
            <div key={i} className="flex-1 h-0.5 rounded-full overflow-hidden"
                 style={{ background:'rgba(255,255,255,0.3)' }}>
              <div className="h-full rounded-full bg-white transition-all"
                   style={{ width: i < storyIdx ? '100%' : i === storyIdx ? '50%' : '0%' }} />
            </div>
          ))}
        </div>

        {/* User info */}
        <div className="absolute top-7 left-3 right-3 flex items-center gap-2 z-10">
          {group.avatar_url
            ? <img src={group.avatar_url} className="w-8 h-8 rounded-full object-cover" alt="" />
            : <div className="w-8 h-8 rounded-full bg-white/20" />
          }
          <span className="text-white text-sm font-semibold">{group.username}</span>
        </div>

        {/* Media */}
        <div className="w-full h-full rounded-2xl overflow-hidden" style={{ background:'#000' }}>
          {story?.media_type === 'video'
            ? <video src={story.media_url} autoPlay playsInline className="w-full h-full object-cover" />
            : <img src={story?.media_url} className="w-full h-full object-cover" alt="" />
          }
        </div>

        {/* Caption */}
        {story?.caption && (
          <div className="absolute bottom-8 left-3 right-3 z-10">
            <p className="text-white text-sm text-center drop-shadow">{story.caption}</p>
          </div>
        )}

        {/* Tap zones */}
        <button onClick={goPrev} className="absolute left-0 top-0 w-1/3 h-full opacity-0" aria-label="Previous" />
        <button onClick={goNext} className="absolute right-0 top-0 w-1/3 h-full opacity-0" aria-label="Next" />
      </div>

      {/* Side navigation */}
      {groupIdx > 0 && (
        <button onClick={() => { setGroupIdx(i=>i-1); setStoryIdx(0); }}
          className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-white">
          <ChevronLeft size={20} />
        </button>
      )}
      {groupIdx < storyGroups.length - 1 && (
        <button onClick={() => { setGroupIdx(i=>i+1); setStoryIdx(0); }}
          className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-white">
          <ChevronRight size={20} />
        </button>
      )}
    </motion.div>
  );
}

// ── Stories Bar ──────────────────────────────────────────────
export default function StoriesBar() {
  const { user }    = useAuthStore();
  const { t }       = useLang();
  const queryClient = useQueryClient();
  const [createModal, setCreateModal] = useState(false);
  const [viewerIdx,   setViewerIdx]   = useState(null);

  const { data } = useQuery('stories',
    () => api.get('/stories').then(r => r.data.data).catch(() => []),
    { refetchInterval: 60000 }
  );
  const stories = data || [];

  const openStory = (idx) => setViewerIdx(idx);

  return (
    <>
      <div style={{ background:'var(--surface)', borderBottom:'1px solid var(--border)' }}>
        <div className="flex gap-4 overflow-x-auto no-scrollbar px-4 py-3">
          {/* Your story */}
          <button onClick={() => setCreateModal(true)}
            className="flex flex-col items-center gap-1.5 flex-shrink-0">
            <div className="relative">
              <div className="w-[62px] h-[62px] rounded-full overflow-hidden"
                   style={{ background:'var(--border)' }}>
                {user?.avatar_url
                  ? <img src={user.avatar_url} className="w-full h-full object-cover" alt="" />
                  : <div className="w-full h-full" />
                }
              </div>
              <div className="absolute -bottom-0.5 -right-0.5 w-[22px] h-[22px] bg-brand rounded-full flex items-center justify-center border-2"
                   style={{ borderColor:'var(--surface)' }}>
                <Plus size={12} className="text-white" strokeWidth={3} />
              </div>
            </div>
            <span className="text-[11px] truncate w-16 text-center" style={{ color:'var(--text)' }}>
              {t('yourStory')}
            </span>
          </button>

          {/* Others' stories */}
          {stories.map((s, i) => (
            <button key={s.id} onClick={() => openStory(i)}
              className="flex flex-col items-center gap-1.5 flex-shrink-0">
              <div className={s.all_viewed ? 'story-ring-viewed' : 'story-ring'}>
                <div className="story-ring-inner">
                  <div className="w-[58px] h-[58px] rounded-full overflow-hidden"
                       style={{ background:'var(--border)' }}>
                    {s.avatar_url
                      ? <img src={s.avatar_url} className="w-full h-full object-cover" alt="" />
                      : <div className="w-full h-full" />
                    }
                  </div>
                </div>
              </div>
              <span className="text-[11px] truncate w-16 text-center" style={{ color:'var(--text)' }}>
                {s.username}
              </span>
            </button>
          ))}
        </div>
      </div>

      {createModal && (
        <CreateStoryModal onClose={() => {
          setCreateModal(false);
          queryClient.invalidateQueries('stories');
        }} />
      )}

      <AnimatePresence>
        {viewerIdx !== null && stories.length > 0 && (
          <StoryViewer
            storyGroups={stories}
            initialIndex={viewerIdx}
            onClose={() => setViewerIdx(null)}
          />
        )}
      </AnimatePresence>
    </>
  );
}
