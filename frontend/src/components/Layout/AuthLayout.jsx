import { Outlet, Link } from 'react-router-dom';

export default function AuthLayout() {
  return (
    <div className="min-h-dvh flex flex-col items-center justify-center px-4 py-10" style={{ background:'var(--bg)' }}>
      <div className="w-full max-w-[350px] space-y-3">
        <Outlet />
      </div>
      <p className="mt-10 text-xs text-center" style={{ color:'var(--muted)' }}>
        © {new Date().getFullYear()} Aurea Corporation
      </p>
    </div>
  );
}
