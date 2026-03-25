import { useQuery } from 'react-query';
import { Link } from 'react-router-dom';
import api from '@/api/axios';
import { Bookmark, Loader2 } from 'lucide-react';

export default function SavedPage() {
  const { data, isLoading } = useQuery('saved', () => api.get('/saves').then(r => r.data.data));

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-serif text-2xl text-ink">Saved</h1>
        <div className="w-8 h-0.5 bg-gold mt-2" />
      </div>

      {isLoading ? (
        <div className="flex justify-center py-10"><Loader2 size={28} className="animate-spin text-gold" /></div>
      ) : !data?.length ? (
        <div className="card p-10 text-center space-y-2">
          <Bookmark size={28} className="mx-auto text-ink/20" />
          <p className="font-serif text-xl">Nothing saved yet</p>
          <p className="text-sm text-ink/40 font-sans">Posts you save will appear here.</p>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-0.5">
          {data.map(post => (
            <Link key={post.id} to={`/p/${post.id}`}
              className="aspect-square overflow-hidden bg-cream-dark group">
              {post.media?.[0] && (
                <img src={post.media[0].media_url} alt="" className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
