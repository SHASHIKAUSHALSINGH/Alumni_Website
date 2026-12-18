"use client";

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Upload,
  Download,
  FileSpreadsheet,
  CheckCircle2,
  XCircle,
  Loader2,
  History,
  Trash2,
  Eye,
} from 'lucide-react';
import { adminApi } from '@/lib/api';
import type { Institution } from '@/types';

interface PreviewRow {
  rowNumber: number;
  name?: string;
  email?: string;
  phone?: string;
  institution?: string;
  department?: string;
  batch?: string;
  status: 'VALID' | 'DUPLICATE_IN_FILE' | 'DUPLICATE_IN_DB' | 'INVALID';
  reason?: string;
}

interface PreviewResponse {
  fileName: string;
  fileHash: string;
  detectedHeaders: string[];
  summary: {
    totalRows: number;
    validCount: number;
    duplicateInFileCount: number;
    duplicateInDbCount: number;
    invalidCount: number;
  };
  previewRows: PreviewRow[];
  errorReportCsv?: string;
}

interface CommitResponse {
  importId: string;
  insertedCount: number;
  skippedDuplicateCount: number;
  failedCount: number;
  errorRows: Array<{ rowNumber?: number; name?: string; email?: string; reason: string }>;
  errorReportCsv?: string;
}

interface ImportHistoryEntry {
  _id: string;
  fileName: string;
  importedByUsername: string;
  totalRows: number;
  insertedCount: number;
  skippedDuplicateCount: number;
  failedCount: number;
  status: string;
  createdAt: string;
}

const SAMPLE_CSV = `Full Name,Passout Year,Branch,Employment Sector,Current Designation,Company,Current City,Mobile No.,Email,LinkedIn Profile,Institution
Shubham Chaurasiya,2020,Civil Engineering,PSU,Management Trainee,Central Coalfields Ltd,Ranchi,9455156966,shubham.sample@example.com,https://linkedin.com/in/shubham,GPCG
Shashi Kaushal Singh,2022,Civil Engineering,Private,Software Developer Engineer,DeHaat,Gurugram,9118754203,shashi.sample@example.com,https://linkedin.com/in/shashi,GPCG`;

function downloadCsvString(content: string, filename: string) {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export default function BulkImportPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [defaultInstitutionId, setDefaultInstitutionId] = useState('');
  const [preview, setPreview] = useState<PreviewResponse | null>(null);
  const [commitResult, setCommitResult] = useState<CommitResponse | null>(null);
  const [history, setHistory] = useState<ImportHistoryEntry[]>([]);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isCommitting, setIsCommitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadMeta = useCallback(async () => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
      router.push('/admin-portal-2025');
      return;
    }
    try {
      const [instRes, histRes] = await Promise.all([
        adminApi.getInstitutions(token),
        adminApi.getImportHistory(token),
      ]);
      if (Array.isArray(instRes?.data)) setInstitutions(instRes.data as Institution[]);
      if (Array.isArray(histRes?.data)) setHistory(histRes.data as ImportHistoryEntry[]);
    } catch {
      // Ignore transient load error for history
    }
  }, [router]);

  useEffect(() => {
    void loadMeta();
  }, [loadMeta]);

  const handleFileSelect = (selectedFile: File) => {
    const lower = selectedFile.name.toLowerCase();
    if (!lower.endsWith('.xlsx') && !lower.endsWith('.xls') && !lower.endsWith('.csv')) {
      setErrorMessage('Please upload an Excel (.xlsx, .xls) or CSV file.');
      return;
    }
    setErrorMessage(null);
    setFile(selectedFile);
    setPreview(null);
    setCommitResult(null);
  };

  const handlePreview = async () => {
    const token = localStorage.getItem('adminToken');
    if (!token || !file) return;
    setIsPreviewing(true);
    setErrorMessage(null);
    setCommitResult(null);
    try {
      const res = await adminApi.previewImport(
        file,
        { institutionId: defaultInstitutionId || undefined },
        token
      );
      setPreview(res.data as PreviewResponse);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Preview failed');
    } finally {
      setIsPreviewing(false);
    }
  };

  const handleCommit = async () => {
    const token = localStorage.getItem('adminToken');
    if (!token || !file) return;
    setIsCommitting(true);
    setErrorMessage(null);
    try {
      const res = await adminApi.commitImport(
        file,
        { institutionId: defaultInstitutionId || undefined },
        token
      );
      setCommitResult(res.data as CommitResponse);
      await loadMeta();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Commit failed');
    } finally {
      setIsCommitting(false);
    }
  };

  const resetForm = () => {
    setFile(null);
    setPreview(null);
    setCommitResult(null);
    setErrorMessage(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div style={{ padding: '2rem', maxWidth: '1240px', margin: '0 auto', color: 'white' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1.75rem' }}>
        <div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 700, marginBottom: '0.25rem' }}>Staged Bulk Import</h1>
          <p style={{ color: '#94a3b8', fontSize: '0.875rem' }}>
            Upload CSV or Excel files, preview validation &amp; duplicate detection, then commit valid rows cleanly.
          </p>
        </div>
        <button
          onClick={() => downloadCsvString(SAMPLE_CSV, 'alumni_import_template.csv')}
          style={{
            padding: '0.6rem 1rem',
            borderRadius: '10px',
            background: 'rgba(59,130,246,0.16)',
            border: '1px solid rgba(59,130,246,0.35)',
            color: '#93c5fd',
            fontSize: '0.85rem',
            fontWeight: 600,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            cursor: 'pointer',
          }}
        >
          <Download style={{ width: '16px', height: '16px' }} />
          Download Template CSV
        </button>
      </div>

      {errorMessage && (
        <div style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.35)', color: '#fca5a5', padding: '0.85rem 1rem', borderRadius: '10px', marginBottom: '1.25rem', fontSize: '0.875rem' }}>
          {errorMessage}
        </div>
      )}

      {/* Upload & Institution Fallback Card */}
      <div style={{ background: 'rgba(30,41,59,0.55)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '14px', padding: '1.5rem', marginBottom: '1.5rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem', alignItems: 'end' }}>
          <div>
            <label style={{ display: 'block', color: '#cbd5e1', fontSize: '0.82rem', fontWeight: 500, marginBottom: '0.45rem' }}>
              Spreadsheet File (.csv, .xlsx, .xls)
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])}
              style={{ color: '#e2e8f0', fontSize: '0.85rem' }}
            />
          </div>

          <div>
            <label htmlFor="default-inst" style={{ display: 'block', color: '#cbd5e1', fontSize: '0.82rem', fontWeight: 500, marginBottom: '0.45rem' }}>
              Default Institution (if column missing)
            </label>
            <select
              id="default-inst"
              value={defaultInstitutionId}
              onChange={(e) => setDefaultInstitutionId(e.target.value)}
              style={{
                width: '100%',
                padding: '0.6rem 0.85rem',
                borderRadius: '10px',
                background: '#0f172a',
                border: '1px solid rgba(255,255,255,0.12)',
                color: 'white',
                fontSize: '0.85rem',
              }}
            >
              <option value="">Detect per row</option>
              {institutions.map((inst) => (
                <option key={inst._id} value={inst._id}>
                  {inst.name} ({inst.shortName})
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
            <button
              onClick={() => void handlePreview()}
              disabled={!file || isPreviewing}
              style={{
                padding: '0.65rem 1.15rem',
                borderRadius: '10px',
                background: '#3b82f6',
                border: 'none',
                color: 'white',
                fontSize: '0.85rem',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                cursor: !file || isPreviewing ? 'not-allowed' : 'pointer',
                opacity: !file || isPreviewing ? 0.6 : 1,
              }}
            >
              {isPreviewing ? <Loader2 style={{ width: '16px', height: '16px', animation: 'spin 1s linear infinite' }} /> : <Eye style={{ width: '16px', height: '16px' }} />}
              {isPreviewing ? 'Parsing...' : '1. Parse & Preview'}
            </button>

            {file && (
              <button
                onClick={resetForm}
                style={{
                  padding: '0.65rem 0.9rem',
                  borderRadius: '10px',
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  color: '#cbd5e1',
                  fontSize: '0.85rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  cursor: 'pointer',
                }}
              >
                <Trash2 style={{ width: '15px', height: '15px' }} />
                Clear
              </button>
            )}
          </div>
        </div>
        {file && (
          <p style={{ marginTop: '0.75rem', fontSize: '0.8rem', color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <FileSpreadsheet style={{ width: '15px', height: '15px', color: '#34d399' }} />
            Selected: {file.name} ({Math.round(file.size / 1024)} KB)
          </p>
        )}
      </div>

      {/* Preview Summary & Table */}
      {preview && (
        <div style={{ background: 'rgba(30,41,59,0.55)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '14px', padding: '1.5rem', marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1.15rem' }}>
            <div>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 700 }}>Validation Preview</h2>
              <p style={{ color: '#94a3b8', fontSize: '0.8rem' }}>
                Existing alumni records in the database are strictly preserved and never overwritten.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
              {preview.errorReportCsv && preview.summary.totalRows - preview.summary.validCount > 0 && (
                <button
                  onClick={() => downloadCsvString(preview.errorReportCsv || '', `preview-errors-${preview.fileName}.csv`)}
                  style={{
                    padding: '0.6rem 1rem',
                    borderRadius: '10px',
                    background: 'rgba(245,158,11,0.15)',
                    border: '1px solid rgba(245,158,11,0.35)',
                    color: '#fcd34d',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Download Error CSV
                </button>
              )}
              <button
                onClick={() => void handleCommit()}
                disabled={isCommitting || preview.summary.validCount === 0}
                style={{
                  padding: '0.6rem 1.25rem',
                  borderRadius: '10px',
                  background: preview.summary.validCount > 0 ? '#16a34a' : '#334155',
                  border: 'none',
                  color: 'white',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  cursor: isCommitting || preview.summary.validCount === 0 ? 'not-allowed' : 'pointer',
                }}
              >
                {isCommitting ? <Loader2 style={{ width: '16px', height: '16px', animation: 'spin 1s linear infinite' }} /> : <Upload style={{ width: '16px', height: '16px' }} />}
                {isCommitting ? 'Importing...' : `2. Commit ${preview.summary.validCount} Valid Rows`}
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.75rem', marginBottom: '1.25rem' }}>
            <div style={{ background: '#0f172a', padding: '0.85rem', borderRadius: '10px' }}>
              <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Total Rows</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 700 }}>{preview.summary.totalRows}</div>
            </div>
            <div style={{ background: '#0f172a', padding: '0.85rem', borderRadius: '10px' }}>
              <div style={{ fontSize: '0.75rem', color: '#34d399' }}>Valid Ready</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 700, color: '#34d399' }}>{preview.summary.validCount}</div>
            </div>
            <div style={{ background: '#0f172a', padding: '0.85rem', borderRadius: '10px' }}>
              <div style={{ fontSize: '0.75rem', color: '#fbbf24' }}>In-File Duplicates</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 700, color: '#fbbf24' }}>{preview.summary.duplicateInFileCount}</div>
            </div>
            <div style={{ background: '#0f172a', padding: '0.85rem', borderRadius: '10px' }}>
              <div style={{ fontSize: '0.75rem', color: '#fb923c' }}>Already in DB</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 700, color: '#fb923c' }}>{preview.summary.duplicateInDbCount}</div>
            </div>
            <div style={{ background: '#0f172a', padding: '0.85rem', borderRadius: '10px' }}>
              <div style={{ fontSize: '0.75rem', color: '#f87171' }}>Invalid Rows</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 700, color: '#f87171' }}>{preview.summary.invalidCount}</div>
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', textAlign: 'left', color: '#94a3b8' }}>
                  <th style={{ padding: '0.55rem' }}>Row</th>
                  <th style={{ padding: '0.55rem' }}>Name</th>
                  <th style={{ padding: '0.55rem' }}>Email</th>
                  <th style={{ padding: '0.55rem' }}>Institution / Dept</th>
                  <th style={{ padding: '0.55rem' }}>Status</th>
                  <th style={{ padding: '0.55rem' }}>Note</th>
                </tr>
              </thead>
              <tbody>
                {preview.previewRows.slice(0, 50).map((row) => (
                  <tr key={row.rowNumber} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <td style={{ padding: '0.55rem', color: '#94a3b8' }}>#{row.rowNumber}</td>
                    <td style={{ padding: '0.55rem', fontWeight: 600 }}>{row.name || '—'}</td>
                    <td style={{ padding: '0.55rem', color: '#cbd5e1' }}>{row.email || '—'}</td>
                    <td style={{ padding: '0.55rem', color: '#cbd5e1' }}>
                      {[row.institution, row.department, row.batch].filter(Boolean).join(' • ') || '—'}
                    </td>
                    <td style={{ padding: '0.55rem' }}>
                      <span
                        style={{
                          padding: '0.2rem 0.55rem',
                          borderRadius: '999px',
                          fontSize: '0.72rem',
                          fontWeight: 600,
                          background: row.status === 'VALID' ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)',
                          color: row.status === 'VALID' ? '#6ee7b7' : '#fca5a5',
                        }}
                      >
                        {row.status}
                      </span>
                    </td>
                    <td style={{ padding: '0.55rem', color: '#fca5a5' }}>{row.reason || ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Commit Result */}
      {commitResult && (
        <div style={{ background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.35)', borderRadius: '14px', padding: '1.25rem', marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              {commitResult.failedCount === 0 ? (
                <CheckCircle2 style={{ width: '24px', height: '24px', color: '#34d399' }} />
              ) : (
                <XCircle style={{ width: '24px', height: '24px', color: '#fbbf24' }} />
              )}
              <div>
                <h3 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0 }}>Import Finished</h3>
                <p style={{ fontSize: '0.85rem', color: '#d1fae5', margin: '0.2rem 0 0' }}>
                  Inserted: {commitResult.insertedCount} • Skipped Duplicates: {commitResult.skippedDuplicateCount} • Failed: {commitResult.failedCount}
                </p>
              </div>
            </div>
            {commitResult.errorReportCsv && commitResult.errorRows.length > 0 && (
              <button
                onClick={() => downloadCsvString(commitResult.errorReportCsv || '', `import-errors-${commitResult.importId}.csv`)}
                style={{ padding: '0.5rem 0.9rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.15)', color: 'white', fontSize: '0.82rem', cursor: 'pointer' }}
              >
                Download Final Error CSV
              </button>
            )}
          </div>
        </div>
      )}

      {/* Import History */}
      <div style={{ background: 'rgba(30,41,59,0.5)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '14px', padding: '1.5rem' }}>
        <h2 style={{ fontSize: '1.05rem', fontWeight: 600, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <History style={{ width: '18px', height: '18px', color: '#60a5fa' }} />
          Import History
        </h2>
        {!history.length ? (
          <p style={{ color: '#94a3b8', fontSize: '0.85rem' }}>No previous imports recorded yet.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', textAlign: 'left', color: '#94a3b8' }}>
                  <th style={{ padding: '0.55rem' }}>File</th>
                  <th style={{ padding: '0.55rem' }}>Imported By</th>
                  <th style={{ padding: '0.55rem' }}>Inserted / Total</th>
                  <th style={{ padding: '0.55rem' }}>Duplicates Skipped</th>
                  <th style={{ padding: '0.55rem' }}>Status</th>
                  <th style={{ padding: '0.55rem' }}>Date</th>
                </tr>
              </thead>
              <tbody>
                {history.map((item) => (
                  <tr key={item._id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <td style={{ padding: '0.55rem', fontWeight: 600 }}>{item.fileName}</td>
                    <td style={{ padding: '0.55rem', color: '#cbd5e1' }}>{item.importedByUsername}</td>
                    <td style={{ padding: '0.55rem' }}>
                      {item.insertedCount} / {item.totalRows}
                    </td>
                    <td style={{ padding: '0.55rem', color: '#fbbf24' }}>{item.skippedDuplicateCount}</td>
                    <td style={{ padding: '0.55rem', color: '#93c5fd' }}>{item.status}</td>
                    <td style={{ padding: '0.55rem', color: '#94a3b8' }}>
                      {new Date(item.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
