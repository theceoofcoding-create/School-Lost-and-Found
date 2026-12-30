import { SiteFooter } from '@/components/shared/SiteFooter';
import { SiteHeader } from '@/components/shared/SiteHeader';
import { DirectoryClient } from '@/components/student/DirectoryClient';

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-ground)]">
      <SiteHeader />
      <div className="flex-1">
        <DirectoryClient />
      </div>
      <div className="pb-16 md:pb-0">
        <SiteFooter />
      </div>
    </div>
  );
}
