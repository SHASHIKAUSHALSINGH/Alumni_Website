"use client";

import { useState, useRef } from 'react';
import {
  Upload,
  Download,
  FileText,
  CheckCircle2,
  XCircle,
  Loader2,
  AlertTriangle,
  Trash2,
  FileSpreadsheet
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface ParsedRow {
  name: string;
  email: string;
  phone: string;
  batch: string;
  department: string;
  role: string;
  company: string;
  location: string;
  linkedin: string;
  isValid: boolean;
  errors: string[];
}

interface ImportResult {
  imported: number;
  failed: number;
  errors: { row: number; message: string }[];
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

const CSV_TEMPLATE = `name,email,phone,batch,department,role,company,location,linkedin
Rahul Sharma,rahul@example.com,9876543210,2020,Computer Science,Software Engineer,Google,Bangalore,https://linkedin.com/in/rahulsharma
Priya Patel,priya@example.com,9812345678,2019,Electronics,Data Analyst,Microsoft,Hyderabad,https://linkedin.com/in/priyapatel`;

const VALID_DEPARTMENTS = [
  'Computer Science', 'Electronics', 'Mechanical', 'Civil',
  'Electrical', 'Information Technology', 'Chemical', 'Other'
];

export default function BulkImportPage() {
  const [file, setFile] = useState<File | null>(null);
  const [parsedData, setParsedData] = useState<ParsedRow[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const downloadTemplate = () => {
    const blob = new Blob([CSV_TEMPLATE], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'alumni_import_template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const validateRow = (row: Record<string, string>): { isValid: boolean; errors: string[] } => {
    const errors: string[] = [];

    if (!row.name || row.name.trim().length < 2) errors.push('Name is required (min 2 chars)');
    if (!row.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email)) errors.push('Valid email required');
    if (!row.batch || isNaN(Number(row.batch))) errors.push('Valid batch year required');
    if (!row.department) errors.push('Department required');
    if (row.phone && !/^\d{10}$/.test(row.phone.replace(/[^0-9]/g, ''))) errors.push('Phone must be 10 digits');

    return { isValid: errors.length === 0, errors };
  };

  const parseCSV = (text: string): ParsedRow[] => {
    const lines = text.trim().split('\n');
    if (lines.length < 2) return [];

    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    const rows: ParsedRow[] = [];

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim());
      const rowObj: Record<string, string> = {};
      headers.forEach((h, idx) => {
        rowObj[h] = values[idx] || '';
      });

      const { isValid, errors } = validateRow(rowObj);

      rows.push({
        name: rowObj.name || '',
        email: rowObj.email || '',
        phone: rowObj.phone || '',
        batch: rowObj.batch || '',
        department: rowObj.department || '',
        role: rowObj.role || rowObj.designation || '',
        company: rowObj.company || '',
        location: rowObj.location || '',
        linkedin: rowObj.linkedin || '',
        isValid,
        errors,
      });
    }
    return rows;
  };

  const handleFile = (selectedFile: File) => {
    if (!selectedFile.name.endsWith('.csv')) {
      alert('Please upload a CSV file');
      return;
    }
    setFile(selectedFile);
    setImportResult(null);
    setIsParsing(true);

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const parsed = parseCSV(text);
      setParsedData(parsed);
      setIsParsing(false);
    };
    reader.readAsText(selectedFile);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files.length > 0) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleImport = async () => {
    const token = localStorage.getItem('adminToken');
    if (!token || parsedData.length === 0) return;

    setIsUploading(true);
    const validRows = parsedData.filter(r => r.isValid);
    let imported = 0;
    let failed = 0;
    const errors: { row: number; message: string }[] = [];

    for (let i = 0; i < validRows.length; i++) {
      try {
        const formData = new FormData();
        const names = validRows[i].name.split(' ');
        formData.append('firstName', names[0]);
        formData.append('lastName', names.slice(1).join(' ') || '');
        formData.append('email', validRows[i].email);
        formData.append('phone', validRows[i].phone);
        formData.append('batch', validRows[i].batch);
        formData.append('department', validRows[i].department);
        formData.append('currentRole', validRows[i].role);
        formData.append('currentCompany', validRows[i].company);
        formData.append('location', validRows[i].location);
        formData.append('linkedin', validRows[i].linkedin);

        const response = await fetch(`${API_BASE}/alumni/submit`, {
          method: 'POST',
          body: formData,
        });

        if (response.ok) {
          imported++;
        } else {
          const data = await response.json();
          failed++;
          errors.push({ row: i + 2, message: data.error || 'Unknown error' });
        }
      } catch {
        failed++;
        errors.push({ row: i + 2, message: 'Network error' });
      }
    }

    setImportResult({ imported, failed, errors });
    setIsUploading(false);
  };

  const clearFile = () => {
    setFile(null);
    setParsedData([]);
    setImportResult(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const validCount = parsedData.filter(r => r.isValid).length;
  const invalidCount = parsedData.filter(r => !r.isValid).length;

  return (
    <div style={{ padding: '1.5rem 2rem' }}>
      {/* Header */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ color: 'white', fontSize: '1.5rem', fontWeight: '700', marginBottom: '0.25rem' }}>
          Bulk Import
        </h1>
        <p style={{ color: '#64748b', fontSize: '0.875rem' }}>
          Import multiple alumni records from a CSV file
        </p>
      </div>

      {/* Instructions + Template Download */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '1rem',
        marginBottom: '1.5rem',
      }}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            background: 'rgba(30, 41, 59, 0.5)',
            backdropFilter: 'blur(12px)',
            borderRadius: '14px',
            padding: '1.25rem',
            border: '1px solid rgba(255,255,255,0.06)',
          }}
        >
          <h3 style={{ color: 'white', fontSize: '0.95rem', fontWeight: '600', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <FileText style={{ width: '18px', height: '18px', color: '#60a5fa' }} />
            CSV Format
          </h3>
          <p style={{ color: '#94a3b8', fontSize: '0.8rem', lineHeight: 1.6 }}>
            Your CSV must include: <strong style={{ color: '#e2e8f0' }}>name, email, phone, batch, department</strong>
          </p>
          <p style={{ color: '#94a3b8', fontSize: '0.8rem', lineHeight: 1.6, marginTop: '0.25rem' }}>
            Optional: <span style={{ color: '#94a3b8' }}>role, company, location, linkedin</span>
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          style={{
            background: 'rgba(30, 41, 59, 0.5)',
            backdropFilter: 'blur(12px)',
            borderRadius: '14px',
            padding: '1.25rem',
            border: '1px solid rgba(255,255,255,0.06)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            gap: '0.75rem',
          }}
        >
          <FileSpreadsheet style={{ width: '32px', height: '32px', color: '#34d399' }} />
          <p style={{ color: '#94a3b8', fontSize: '0.8rem', textAlign: 'center' }}>
            Download our template to get started
          </p>
          <button
            onClick={downloadTemplate}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.5rem 1.25rem',
              background: 'linear-gradient(135deg, #059669, #10b981)',
              border: 'none',
              borderRadius: '8px',
              color: 'white',
              cursor: 'pointer',
              fontSize: '0.85rem',
              fontWeight: '500',
            }}
          >
            <Download style={{ width: '16px', height: '16px' }} />
            Download Template
          </button>
        </motion.div>
      </div>

      {/* Upload Area */}
      {!importResult && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <div
            onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            onClick={() => !file && fileInputRef.current?.click()}
            style={{
              background: dragActive
                ? 'rgba(59,130,246,0.1)'
                : 'rgba(30, 41, 59, 0.5)',
              backdropFilter: 'blur(12px)',
              borderRadius: '14px',
              padding: file ? '1.25rem' : '3rem 2rem',
              border: dragActive
                ? '2px dashed #3b82f6'
                : '2px dashed rgba(255,255,255,0.08)',
              textAlign: 'center',
              cursor: file ? 'default' : 'pointer',
              transition: 'all 0.2s',
              marginBottom: '1.5rem',
            }}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
              style={{ display: 'none' }}
            />

            {!file ? (
              <>
                <div style={{
                  width: '64px', height: '64px', borderRadius: '50%',
                  background: 'rgba(59,130,246,0.15)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  margin: '0 auto 1rem',
                }}>
                  <Upload style={{ width: '28px', height: '28px', color: '#60a5fa' }} />
                </div>
                <p style={{ color: 'white', fontSize: '1rem', fontWeight: '500', marginBottom: '0.25rem' }}>
                  Drop your CSV file here
                </p>
                <p style={{ color: '#64748b', fontSize: '0.8rem' }}>
                  or click to browse • CSV files only
                </p>
              </>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{
                    width: '44px', height: '44px', borderRadius: '10px',
                    background: 'rgba(59,130,246,0.15)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    <FileText style={{ width: '22px', height: '22px', color: '#60a5fa' }} />
                  </div>
                  <div>
                    <p style={{ color: 'white', fontSize: '0.9rem', fontWeight: '500' }}>{file.name}</p>
                    <p style={{ color: '#64748b', fontSize: '0.75rem' }}>
                      {(file.size / 1024).toFixed(1)} KB • {parsedData.length} rows found
                    </p>
                  </div>
                </div>
                <button
                  onClick={clearFile}
                  style={{
                    padding: '6px', background: 'rgba(239,68,68,0.15)',
                    border: 'none', borderRadius: '8px', cursor: 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}
                >
                  <Trash2 style={{ width: '16px', height: '16px', color: '#f87171' }} />
                </button>
              </div>
            )}
          </div>
        </motion.div>
      )}

      {/* Parsing Loader */}
      {isParsing && (
        <div style={{ textAlign: 'center', padding: '2rem' }}>
          <Loader2 style={{ width: '2rem', height: '2rem', color: '#3b82f6', animation: 'spin 1s linear infinite', margin: '0 auto' }} />
          <p style={{ color: '#94a3b8', marginTop: '0.75rem', fontSize: '0.85rem' }}>Parsing CSV file...</p>
        </div>
      )}

      {/* Preview Table */}
      {parsedData.length > 0 && !importResult && !isParsing && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {/* Validation Summary */}
          <div style={{
            display: 'flex', gap: '1rem', marginBottom: '1rem',
          }}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: '0.5rem',
              padding: '0.5rem 1rem',
              backgroundColor: 'rgba(22,101,52,0.2)',
              borderRadius: '8px',
              border: '1px solid rgba(22,163,74,0.3)',
            }}>
              <CheckCircle2 style={{ width: '16px', height: '16px', color: '#86efac' }} />
              <span style={{ color: '#86efac', fontSize: '0.85rem', fontWeight: '500' }}>
                {validCount} valid
              </span>
            </div>
            {invalidCount > 0 && (
              <div style={{
                display: 'flex', alignItems: 'center', gap: '0.5rem',
                padding: '0.5rem 1rem',
                backgroundColor: 'rgba(153,27,27,0.2)',
                borderRadius: '8px',
                border: '1px solid rgba(220,38,38,0.3)',
              }}>
                <XCircle style={{ width: '16px', height: '16px', color: '#fca5a5' }} />
                <span style={{ color: '#fca5a5', fontSize: '0.85rem', fontWeight: '500' }}>
                  {invalidCount} invalid
                </span>
              </div>
            )}
          </div>

          {/* Preview Table */}
          <div style={{
            background: 'rgba(30, 41, 59, 0.5)',
            backdropFilter: 'blur(12px)',
            borderRadius: '14px',
            border: '1px solid rgba(255,255,255,0.06)',
            overflow: 'hidden',
            marginBottom: '1.25rem',
          }}>
            <div style={{ overflowX: 'auto', maxHeight: '400px', overflowY: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ backgroundColor: 'rgba(255,255,255,0.03)', position: 'sticky', top: 0, zIndex: 1 }}>
                    {['#', 'Status', 'Name', 'Email', 'Phone', 'Batch', 'Department', 'Errors'].map(h => (
                      <th key={h} style={{
                        padding: '0.65rem 0.75rem', textAlign: 'left',
                        color: '#64748b', fontSize: '0.7rem', fontWeight: '600',
                        textTransform: 'uppercase', letterSpacing: '0.05em',
                        backgroundColor: '#1e293b',
                      }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {parsedData.map((row, idx) => (
                    <tr key={idx} style={{
                      borderBottom: '1px solid rgba(255,255,255,0.04)',
                      backgroundColor: row.isValid ? 'transparent' : 'rgba(239,68,68,0.05)',
                    }}>
                      <td style={{ padding: '0.65rem 0.75rem', color: '#64748b', fontSize: '0.8rem' }}>{idx + 1}</td>
                      <td style={{ padding: '0.65rem 0.75rem' }}>
                        {row.isValid ? (
                          <CheckCircle2 style={{ width: '16px', height: '16px', color: '#86efac' }} />
                        ) : (
                          <XCircle style={{ width: '16px', height: '16px', color: '#fca5a5' }} />
                        )}
                      </td>
                      <td style={{ padding: '0.65rem 0.75rem', color: 'white', fontSize: '0.8rem' }}>{row.name}</td>
                      <td style={{ padding: '0.65rem 0.75rem', color: '#94a3b8', fontSize: '0.8rem' }}>{row.email}</td>
                      <td style={{ padding: '0.65rem 0.75rem', color: '#94a3b8', fontSize: '0.8rem' }}>{row.phone}</td>
                      <td style={{ padding: '0.65rem 0.75rem', color: '#94a3b8', fontSize: '0.8rem' }}>{row.batch}</td>
                      <td style={{ padding: '0.65rem 0.75rem', color: '#94a3b8', fontSize: '0.8rem' }}>{row.department}</td>
                      <td style={{ padding: '0.65rem 0.75rem', color: '#fca5a5', fontSize: '0.75rem' }}>
                        {row.errors.join(', ')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Import Button */}
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
            <button
              onClick={clearFile}
              style={{
                padding: '0.6rem 1.25rem', backgroundColor: 'transparent',
                border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px',
                color: '#94a3b8', cursor: 'pointer', fontSize: '0.85rem',
              }}
            >Cancel</button>
            <button
              onClick={handleImport}
              disabled={validCount === 0 || isUploading}
              style={{
                padding: '0.6rem 1.5rem',
                background: validCount === 0 ? '#374151' : 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
                border: 'none', borderRadius: '8px', color: 'white',
                cursor: validCount === 0 ? 'not-allowed' : 'pointer',
                display: 'flex', alignItems: 'center', gap: '0.5rem',
                fontSize: '0.85rem', fontWeight: '500',
              }}
            >
              {isUploading ? (
                <>
                  <Loader2 style={{ width: '16px', height: '16px', animation: 'spin 1s linear infinite' }} />
                  Importing...
                </>
              ) : (
                <>
                  <Upload style={{ width: '16px', height: '16px' }} />
                  Import {validCount} Records
                </>
              )}
            </button>
          </div>
        </motion.div>
      )}

      {/* Import Result */}
      <AnimatePresence>
        {importResult && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            style={{
              background: 'rgba(30, 41, 59, 0.5)',
              backdropFilter: 'blur(12px)',
              borderRadius: '14px',
              padding: '2rem',
              border: '1px solid rgba(255,255,255,0.06)',
              textAlign: 'center',
            }}
          >
            <div style={{
              width: '72px', height: '72px', borderRadius: '50%',
              background: importResult.failed === 0 ? 'rgba(22,163,74,0.15)' : 'rgba(234,179,8,0.15)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 1.25rem',
            }}>
              {importResult.failed === 0 ? (
                <CheckCircle2 style={{ width: '36px', height: '36px', color: '#86efac' }} />
              ) : (
                <AlertTriangle style={{ width: '36px', height: '36px', color: '#fbbf24' }} />
              )}
            </div>

            <h2 style={{ color: 'white', fontSize: '1.25rem', fontWeight: '600', marginBottom: '0.5rem' }}>
              Import Complete
            </h2>
            <p style={{ color: '#94a3b8', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
              {importResult.imported} records imported successfully
              {importResult.failed > 0 && `, ${importResult.failed} failed`}
            </p>

            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', marginBottom: '1.5rem' }}>
              <div style={{
                padding: '0.75rem 1.5rem', backgroundColor: 'rgba(22,101,52,0.2)',
                borderRadius: '10px', border: '1px solid rgba(22,163,74,0.3)',
              }}>
                <p style={{ color: '#86efac', fontSize: '1.5rem', fontWeight: '700' }}>{importResult.imported}</p>
                <p style={{ color: '#86efac', fontSize: '0.75rem' }}>Imported</p>
              </div>
              {importResult.failed > 0 && (
                <div style={{
                  padding: '0.75rem 1.5rem', backgroundColor: 'rgba(153,27,27,0.2)',
                  borderRadius: '10px', border: '1px solid rgba(220,38,38,0.3)',
                }}>
                  <p style={{ color: '#fca5a5', fontSize: '1.5rem', fontWeight: '700' }}>{importResult.failed}</p>
                  <p style={{ color: '#fca5a5', fontSize: '0.75rem' }}>Failed</p>
                </div>
              )}
            </div>

            {/* Error Details */}
            {importResult.errors.length > 0 && (
              <div style={{
                textAlign: 'left', backgroundColor: '#0f172a', borderRadius: '10px',
                padding: '1rem', marginBottom: '1.25rem', maxHeight: '200px', overflowY: 'auto',
              }}>
                <p style={{ color: '#f87171', fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.5rem' }}>
                  Error Details:
                </p>
                {importResult.errors.map((err, i) => (
                  <p key={i} style={{ color: '#94a3b8', fontSize: '0.75rem', marginBottom: '0.25rem' }}>
                    Row {err.row}: {err.message}
                  </p>
                ))}
              </div>
            )}

            <button
              onClick={clearFile}
              style={{
                padding: '0.6rem 1.5rem',
                background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
                border: 'none', borderRadius: '8px', color: 'white',
                cursor: 'pointer', fontSize: '0.85rem', fontWeight: '500',
              }}
            >
              Import Another File
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <style jsx global>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
