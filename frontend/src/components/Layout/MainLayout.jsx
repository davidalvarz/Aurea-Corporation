import { Outlet } from 'react-router-dom';
import { SocketProvider } from '@/contexts/SocketContext';
import Sidebar   from './Sidebar';
import MobileNav from './MobileNav';

export default function MainLayout() {
  return (
    <SocketProvider>
      <div className="min-h-dvh" style={{ background:'var(--bg)' }}>
        <Sidebar />
        <main className="lg:ml-[244px] pb-14 lg:pb-0">
          <div className="max-w-[470px] mx-auto">
            <Outlet />
          </div>
        </main>
        <MobileNav />
      </div>
    </SocketProvider>
  );
}
