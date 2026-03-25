import { useEffect } from 'react';
import { useInView } from 'react-intersection-observer';
import { useInfiniteQuery } from 'react-query';
import api from '@/api/axios';
import PostCard from '@/components/Post/PostCard';
import StoriesBar from '@/components/User/StoriesBar';
import { useLang } from '@/contexts/LanguageContext';
import { Loader2 } from 'lucide-react';

const fetchFeed = async ({ pageParam = 1 }) => {
  const { data } = await api.get(`/feed?page=${pageParam}&limit=10`);
  return data;
};

export default function FeedPage() {
  const { t } = useLang();
  const { ref, inView } = useInView();
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading } =
    useInfiniteQuery('feed', fetchFeed, {
      getNextPageParam: (last, pages) => last.hasMore ? pages.length+1 : undefined,
    });

  useEffect(() => {
    if (inView && hasNextPage && !isFetchingNextPage) fetchNextPage();
  }, [inView]);

  const posts = data?.pages.flatMap(p => p.data) ?? [];

  return (
    <div>
      <StoriesBar />

      {isLoading && (
        <div className="flex justify-center py-10">
          <Loader2 size={26} className="animate-spin" style={{ color:'var(--muted)' }} />
        </div>
      )}

      {!isLoading && posts.length === 0 && (
        <div className="px-4 py-14 text-center">
          <p className="font-semibold text-base" style={{ color:'var(--text)' }}>{t('noFeed')}</p>
          <p className="text-sm mt-1" style={{ color:'var(--muted)' }}>{t('followPeople')}</p>
        </div>
      )}

      <div>
        {posts.map(post => <PostCard key={post.id} post={post} />)}
      </div>

      <div ref={ref} className="flex justify-center py-6">
        {isFetchingNextPage && <Loader2 size={22} className="animate-spin" style={{ color:'var(--muted)' }} />}
      </div>
    </div>
  );
}
