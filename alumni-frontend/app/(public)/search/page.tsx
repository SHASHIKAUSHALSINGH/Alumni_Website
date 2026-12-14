import { Suspense } from 'react';
import SearchAlumni from '@/components/features/alumni/SearchAlumni';

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div style={{ minHeight: '100vh', backgroundColor: '#f9fafb', padding: '6rem 1rem', textAlign: 'center', color: '#6b7280' }}>
          Loading alumni directory...
        </div>
      }
    >
      <SearchAlumni />
    </Suspense>
  );
}
