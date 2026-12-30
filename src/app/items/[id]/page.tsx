import { SiteFooter } from '@/components/shared/SiteFooter';
import { SiteHeader } from '@/components/shared/SiteHeader';
import { StorageNotice } from '@/components/shared/StorageNotice';
import { ItemDetailClient } from '@/components/student/ItemDetailClient';

interface ItemPageProps {
  params: Promise<{ id: string }>;
}

export default async function ItemDetailPage({ params }: ItemPageProps) {
  const { id } = await params;

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-ground)]">
      <SiteHeader />
      <div className="flex-1">
        <ItemDetailClient itemId={id} />
      </div>
      <SiteFooter />
      <StorageNotice />
    </div>
  );
}
