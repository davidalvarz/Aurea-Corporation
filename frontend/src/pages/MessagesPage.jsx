import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Link } from 'react-router-dom';
import api from '@/api/axios';
import { useAuthStore } from '@/contexts/authStore';
import { useSocket } from '@/contexts/SocketContext';
import { useLang } from '@/contexts/LanguageContext';
import VerifiedBadge from '@/components/common/VerifiedBadge';
import { Loader2, Send, ArrowLeft, Search, Edit, X } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useDebounce } from '@/hooks/useDebounce';
import toast from 'react-hot-toast';
import clsx from 'clsx';

export default function MessagesPage() {
  const { conversationId } = useParams();
  const { user }           = useAuthStore();
  const { socket }         = useSocket();
  const { t }              = useLang();
  const navigate           = useNavigate();
  const bottomRef          = useRef(null);
  const inputRef           = useRef(null);

  const [conversations, setConversations] = useState([]);
  const [messages,      setMessages]      = useState([]);
  const [text,          setText]          = useState('');
  const [sending,       setSending]       = useState(false);
  const [loading,       setLoading]       = useState(false);
  const [searchQ,       setSearchQ]       = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [activeConv,    setActiveConv]    = useState(null);
  const debouncedSearch = useDebounce(searchQ, 400);

  // Load conversations
  useEffect(() => {
    api.get('/messages').then(({ data }) => setConversations(data.data || [])).catch(() => {});
  }, []);

  // Load messages when conversationId changes
  useEffect(() => {
    if (!conversationId) return;
    setLoading(true);
    setMessages([]);
    api.get(`/messages/${conversationId}`)
      .then(({ data }) => {
        setMessages(data.data || []);
        setTimeout(() => bottomRef.current?.scrollIntoView({ behavior:'instant' }), 50);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [conversationId]);

  // Set active conversation info
  useEffect(() => {
    if (conversationId && conversations.length) {
      const c = conversations.find(c => c.id === conversationId);
      if (c) setActiveConv(c);
    }
  }, [conversationId, conversations]);

  // Real-time socket messages
  useEffect(() => {
    if (!socket) return;
    const handler = ({ message, conversationId: cid }) => {
      if (cid === conversationId) {
        setMessages(m => [...m, message]);
        setTimeout(() => bottomRef.current?.scrollIntoView({ behavior:'smooth' }), 50);
      }
      setConversations(c => c.map(conv =>
        conv.id === cid
          ? { ...conv, last_message: message.content, last_message_at: message.created_at, unread_count: cid !== conversationId ? +conv.unread_count + 1 : 0 }
          : conv
      ));
    };
    socket.on('message:new', handler);
    return () => socket.off('message:new', handler);
  }, [socket, conversationId]);

  // Search users
  useEffect(() => {
    if (debouncedSearch.length < 2) { setSearchResults([]); return; }
    setSearchLoading(true);
    api.get(`/search?q=${encodeURIComponent(debouncedSearch)}&type=users`)
      .then(({ data }) => setSearchResults(data.data?.users || []))
      .catch(() => setSearchResults([]))
      .finally(() => setSearchLoading(false));
  }, [debouncedSearch]);

  const startDM = async (targetUserId) => {
    try {
      const { data } = await api.post(`/messages/with/${targetUserId}`);
      setSearchQ('');
      setSearchResults([]);
      const { data: convs } = await api.get('/messages');
      setConversations(convs.data || []);
      navigate(`/messages/${data.data.conversationId}`);
    } catch { toast.error('Failed to start conversation.'); }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim() || !conversationId || sending) return;
    const content = text.trim();
    setText('');
    setSending(true);
    try {
      const { data } = await api.post(`/messages/${conversationId}`, { content });
      setMessages(m => [...m, data.data]);
      setConversations(c => c.map(conv =>
        conv.id === conversationId
          ? { ...conv, last_message: content, last_message_at: new Date().toISOString() }
          : conv
      ));
      setTimeout(() => {
        bottomRef.current?.scrollIntoView({ behavior:'smooth' });
        inputRef.current?.focus();
      }, 50);
    } catch { toast.error('Failed to send.'); setText(content); }
    finally { setSending(false); }
  };

  return (
    <div className="flex"
         style={{ height:'100dvh', background:'var(--surface)', overflow:'hidden' }}>

      {/* ── LEFT: Conversations list ─────────────────────── */}
      <div className={clsx(
          'flex flex-col flex-shrink-0',
          'border-r',
          conversationId ? 'hidden lg:flex lg:w-[340px]' : 'w-full lg:w-[340px]'
        )}
        style={{ borderColor:'var(--border)', height:'100dvh' }}>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 flex-shrink-0"
             style={{ borderBottom:'1px solid var(--border)' }}>
          <span className="font-bold text-base" style={{ color:'var(--text)' }}>{user?.username}</span>
          <button style={{ color:'var(--text)' }} title="New message">
            <Edit size={20} strokeWidth={1.5} />
          </button>
        </div>

        {/* Search bar */}
        <div className="px-4 py-3 flex-shrink-0"
             style={{ borderBottom:'1px solid var(--border)' }}>
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg"
               style={{ background:'var(--bg)', border:'1px solid var(--border)' }}>
            <Search size={15} style={{ color:'var(--muted)' }} className="flex-shrink-0" />
            <input value={searchQ} onChange={e => setSearchQ(e.target.value)}
              className="flex-1 bg-transparent text-sm outline-none"
              style={{ color:'var(--text)' }}
              placeholder={t('searchPeople')} />
            {searchLoading && <Loader2 size={14} className="animate-spin flex-shrink-0" style={{ color:'var(--muted)' }} />}
            {searchQ && !searchLoading && (
              <button onClick={() => { setSearchQ(''); setSearchResults([]); }} style={{ color:'var(--muted)' }}>
                <X size={14} />
              </button>
            )}
          </div>

          {/* Search results dropdown */}
          {searchResults.length > 0 && (
            <div className="mt-2 rounded-xl overflow-hidden shadow-lg"
                 style={{ background:'var(--surface)', border:'1px solid var(--border)' }}>
              {searchResults.slice(0,6).map(u => (
                <button key={u.id} onClick={() => startDM(u.id)}
                  className="flex items-center gap-3 px-4 py-3 w-full text-left transition-colors"
                  style={{ borderBottom:'1px solid var(--border)' }}
                  onMouseEnter={e => e.currentTarget.style.background='var(--border)'}
                  onMouseLeave={e => e.currentTarget.style.background='transparent'}>
                  {u.avatar_url
                    ? <img src={u.avatar_url} className="avatar-ig w-10 h-10 flex-shrink-0" alt="" />
                    : <div className="avatar-ig w-10 h-10 flex-shrink-0" />
                  }
                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <span className="text-sm font-semibold truncate" style={{ color:'var(--text)' }}>{u.username}</span>
                      {u.is_verified && <VerifiedBadge size={13} />}
                    </div>
                    {u.full_name && <p className="text-xs truncate" style={{ color:'var(--muted)' }}>{u.full_name}</p>}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Conversations */}
        <div className="flex-1 overflow-y-auto">
          {conversations.length === 0 ? (
            <div className="text-center py-10 px-4">
              <p className="text-sm" style={{ color:'var(--muted)' }}>{t('noMessages')}</p>
              <p className="text-xs mt-1" style={{ color:'var(--muted)' }}>Search for someone to start a conversation.</p>
            </div>
          ) : conversations.map(conv => (
            <button key={conv.id} onClick={() => navigate(`/messages/${conv.id}`)}
              className="flex items-center gap-3 px-4 py-3 w-full text-left transition-colors"
              style={{ background: conv.id===conversationId ? 'var(--border)' : 'transparent' }}
              onMouseEnter={e => { if (conv.id!==conversationId) e.currentTarget.style.background='var(--bg)'; }}
              onMouseLeave={e => { if (conv.id!==conversationId) e.currentTarget.style.background='transparent'; }}>
              <div className="relative flex-shrink-0">
                {conv.avatar_url
                  ? <img src={conv.avatar_url} className="avatar-ig w-14 h-14" alt="" />
                  : <div className="avatar-ig w-14 h-14 flex items-center justify-center text-lg font-bold"
                         style={{ color:'var(--muted)' }}>{conv.username?.[0]?.toUpperCase()}</div>
                }
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1 min-w-0">
                    <span className="text-sm font-semibold truncate" style={{ color:'var(--text)' }}>{conv.username}</span>
                    {conv.is_verified && <VerifiedBadge size={12} />}
                  </div>
                  {conv.last_message_at && (
                    <span className="text-xs flex-shrink-0" style={{ color:'var(--muted)' }}>
                      {formatDistanceToNow(new Date(conv.last_message_at), { addSuffix:false })}
                    </span>
                  )}
                </div>
                <p className="text-sm truncate mt-0.5" style={{
                  color: +conv.unread_count > 0 ? 'var(--text)' : 'var(--muted)',
                  fontWeight: +conv.unread_count > 0 ? '600' : '400',
                }}>
                  {conv.last_message || t('startConversation')}
                </p>
                {+conv.unread_count > 0 && <div className="w-2 h-2 rounded-full bg-brand mt-1" />}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* ── RIGHT: Chat area ────────────────────────────── */}
      {conversationId ? (
        <div className="flex-1 flex flex-col" style={{ height:'100dvh', minWidth:0 }}>
          {/* Chat header */}
          <div className="flex items-center gap-3 px-4 py-3 flex-shrink-0"
               style={{ borderBottom:'1px solid var(--border)', background:'var(--surface)' }}>
            <button onClick={() => navigate('/messages')} className="lg:hidden flex-shrink-0"
              style={{ color:'var(--text)' }}>
              <ArrowLeft size={20} />
            </button>
            {activeConv?.avatar_url
              ? <img src={activeConv.avatar_url} className="avatar-ig w-10 h-10 flex-shrink-0" alt="" />
              : <div className="avatar-ig w-10 h-10 flex-shrink-0" />
            }
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <Link to={`/${activeConv?.username}`}
                  className="font-semibold text-sm hover:underline truncate"
                  style={{ color:'var(--text)' }}>
                  {activeConv?.username}
                </Link>
                {activeConv?.is_verified && <VerifiedBadge size={14} />}
              </div>
              {activeConv?.full_name && (
                <p className="text-xs truncate" style={{ color:'var(--muted)' }}>{activeConv.full_name}</p>
              )}
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-1"
               style={{ background:'var(--bg)' }}>
            {loading ? (
              <div className="flex justify-center py-8">
                <Loader2 size={22} className="animate-spin" style={{ color:'var(--muted)' }} />
              </div>
            ) : messages.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-sm" style={{ color:'var(--muted)' }}>Say hello! 👋</p>
              </div>
            ) : messages.map((msg, i) => {
              const isMe = msg.sender_id === user?.id;
              const prevSame = i > 0 && messages[i-1]?.sender_id === msg.sender_id;
              return (
                <div key={msg.id}
                  className={clsx('flex items-end gap-2', isMe ? 'justify-end' : 'justify-start')}
                  style={{ marginTop: prevSame ? '2px' : '8px' }}>
                  {!isMe && (
                    <div className="w-7 flex-shrink-0">
                      {!prevSame && msg.avatar_url && (
                        <img src={msg.avatar_url} className="avatar-ig w-7 h-7" alt="" />
                      )}
                    </div>
                  )}
                  <div className={clsx('max-w-[70%] px-4 py-2.5 text-sm leading-relaxed',
                    isMe ? 'rounded-[20px] rounded-br-[4px]' : 'rounded-[20px] rounded-bl-[4px]'
                  )}
                  style={isMe
                    ? { background:'#0095F6', color:'#fff' }
                    : { background:'var(--border)', color:'var(--text)' }
                  }>
                    {msg.content}
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <form onSubmit={handleSend}
            className="flex items-center gap-3 px-4 py-3 flex-shrink-0"
            style={{ borderTop:'1px solid var(--border)', background:'var(--surface)' }}>
            <input
              ref={inputRef}
              value={text}
              onChange={e => setText(e.target.value)}
              onKeyDown={e => { if (e.key==='Enter' && !e.shiftKey) handleSend(e); }}
              className="flex-1 text-sm px-4 py-2.5 rounded-full outline-none"
              style={{ background:'var(--bg)', border:'1px solid var(--border)', color:'var(--text)' }}
              placeholder={t('message_placeholder')}
            />
            <button type="submit" disabled={!text.trim() || sending}
              className="flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center transition-all bg-brand disabled:opacity-40">
              {sending
                ? <Loader2 size={16} className="animate-spin text-white" />
                : <Send size={16} className="text-white" style={{ marginLeft:'2px' }} />
              }
            </button>
          </form>
        </div>
      ) : (
        /* Empty state (desktop only) */
        <div className="flex-1 hidden lg:flex flex-col items-center justify-center gap-4"
             style={{ background:'var(--bg)' }}>
          <div className="w-24 h-24 rounded-full border-2 flex items-center justify-center"
               style={{ borderColor:'var(--text)' }}>
            <Send size={36} strokeWidth={1} style={{ color:'var(--text)', marginLeft:'3px' }} />
          </div>
          <div className="text-center">
            <p className="font-semibold text-xl mb-1" style={{ color:'var(--text)' }}>{t('yourMessages')}</p>
            <p className="text-sm" style={{ color:'var(--muted)' }}>{t('sendPrivate')}</p>
          </div>
          <button onClick={() => inputRef.current?.focus()} className="btn-brand px-6">
            Send message
          </button>
        </div>
      )}
    </div>
  );
}
