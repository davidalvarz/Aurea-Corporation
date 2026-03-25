import { useInfiniteQuery } from 'react-query';
import { useInView } from 'react-intersection-observer';
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '@/api/axios';
import { Loader2 } from 'lucide-react';
import clsx from 'clsx';

const fetchExplore = async ({ pageParam = 1 }) => {
  const { data } = await api.get(`/explore?page=${pageParam}&limit=15`);
  return data;
};

export default function ExplorePage() {
  const { ref, inView } = useInView();
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading } =
    useInfiniteQuery('explore', fetchExplore, {
      getNextPageParam: (last, pages) => last.data?.length >= 15 ? pages.length + 1 : undefined,
    });

  useEffect(() => {
    if (inView && hasNextPage && !isFetchingNextPage) fetchNextPage();
  }, [inView]);

  const posts = data?.pages.flatMap(p => p.data) ?? [];

  return (
    <div>
      {isLoading ? (
        <div className="flex justify-center py-10">
          <Loader2 size={26} className="animate-spin" style={{ color:'var(--muted)' }} />
        </div>
      ) : posts.length === 0 ? (
        <div className="text-center py-12">
          <p className="font-semibold" style={{ color:'var(--text)' }}>Nothing to explore yet</p>
          <p className="text-sm mt-1" style={{ color:'var(--muted)' }}>Public posts will appear here.</p>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-[2px]">
          {posts.map((post, i) => {
            const media   = post.media?.[0];
            const isLarge = i % 7 === 0;
            return (
              <Link key={post.id} to={`/p/${post.id}`}
                className={clsx('relative group overflow-hidden aspect-square', isLarge && 'col-span-2 row-span-2')}
                style={{ background:'var(--border)' }}>
                {media && (
                  <img src={media.media_url} alt="" className="w-full h-full object-cover transition-opacity group-hover:opacity-90" />
                )}
                <div className="absolute inset-0 transition-all flex items-center justify-center gap-4 opacity-0 group-hover:opacity-100"
                     style={{ background:'rgba(0,0,0,0.25)' }}>
                  <span className="text-white font-bold text-sm drop-shadow">♥ {post.likes_count||0}</span>
                  <span className="text-white font-bold text-sm drop-shadow">💬 {post.comments_count||0}</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
      <div ref={ref} className="flex justify-center py-6">
        {isFetchingNextPage && <Loader2 size={20} className="animate-spin" style={{ color:'var(--muted)' }} />}
      </div>
    </div>
  );
}
