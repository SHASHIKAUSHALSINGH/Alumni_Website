import RegisterPage from '@/components/features/alumni/RegisterPage';

interface RegisterRouteProps {
  searchParams?: Promise<{ institution?: string }>;
}

export default async function Page({ searchParams }: RegisterRouteProps) {
  const resolvedParams = searchParams ? await searchParams : undefined;
  return <RegisterPage initialInstitutionSlug={resolvedParams?.institution} />;
}
