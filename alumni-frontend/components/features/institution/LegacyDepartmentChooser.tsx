import Link from 'next/link';
import { School, Landmark, ArrowRight } from 'lucide-react';
import type { DepartmentSlug } from './institutionRouting';

const DEPT_LABELS: Record<DepartmentSlug, string> = {
  civil: 'Department of Civil Engineering',
  electrical: 'Department of Electrical Engineering',
  electronics: 'Department of Electronics Engineering',
  mechanical: 'Department of Mechanical Engineering',
  'drone-technology': 'PG Diploma in Drone Technology',
};

export default function LegacyDepartmentChooser({
  departmentSlug,
}: {
  departmentSlug: DepartmentSlug;
}) {
  const title = DEPT_LABELS[departmentSlug];

  return (
    <div className="min-h-[75vh] bg-slate-50 py-16 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
      <div className="max-w-3xl w-full bg-white rounded-3xl border border-slate-200 p-8 sm:p-10 shadow-sm">
        <span className="inline-block px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold border border-blue-100 mb-3">
          Select Institution
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-2">{title}</h1>
        <p className="text-sm sm:text-base text-slate-600 mb-8">
          This engineering discipline is offered at both government polytechnic campuses in
          Azamgarh. Please choose the institution you would like to view:
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Link
            href={`/institution/sbp-azamgarh/departments/${departmentSlug}`}
            className="group rounded-2xl border border-slate-200 hover:border-blue-400 hover:bg-blue-50/40 p-6 transition-all flex flex-col justify-between gap-4 no-underline"
          >
            <div>
              <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3">
                <School className="w-6 h-6" />
              </div>
              <h2 className="text-base font-bold text-slate-900 group-hover:text-blue-700">
                Savitri Bai Phule Government Polytechnic, Azamgarh
              </h2>
              <p className="text-xs text-slate-500 mt-1">Established 1963 • Harra Ki Chungi</p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600">
              <span>View Department</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </span>
          </Link>

          <Link
            href={`/institution/gp-bhilihili/departments/${departmentSlug}`}
            className="group rounded-2xl border border-slate-200 hover:border-blue-400 hover:bg-blue-50/40 p-6 transition-all flex flex-col justify-between gap-4 no-underline"
          >
            <div>
              <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-3">
                <Landmark className="w-6 h-6" />
              </div>
              <h2 className="text-base font-bold text-slate-900 group-hover:text-blue-700">
                Government Polytechnic Bhilihili, Azamgarh
              </h2>
              <p className="text-xs text-slate-500 mt-1">Established 2010 • Tarwa, Lalganj</p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600">
              <span>View Department</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}
