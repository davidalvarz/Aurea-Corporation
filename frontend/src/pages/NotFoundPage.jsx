import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="min-h-dvh flex flex-col items-center justify-center bg-cream-soft px-6">
      <h1 className="font-serif text-8xl text-ink/10 font-light">404</h1>
      <p className="font-serif text-2xl text-ink mt-2">Page not found</p>
      <p className="font-sans text-sm text-ink/40 mt-2 mb-6">The page you're looking for doesn't exist.</p>
      <Link to="/" className="btn-primary">Back to Feed</Link>
    </div>
  );
}
