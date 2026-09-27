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
import { adminApi } from '@/lib/api';

interface ImportResult {
  inserted: number;
  updated: number;
  errorsCount: number;
  errors: { name?: string; row?: number; error: string; message?: string }[];
}

const SAMPLE_CSV = `Full Name,Passout Year,Branch,Current Status,Current Job Title/Role,Company / Organization,Current Location,Hometown,Mobile No.,Email,LinkedIn Profile,Cloudinary Direct Link
Shubham Chaurasiya,2020,Civil Engineering,Working,Management Trainee,Central Coalfields Ltd,Ranchi,Azamgarh,9455156966,shubhamchaurasiya1006@gmail.com,https://linkedin.com/in/shubham,https://lh3.googleusercontent.com/d/1qWQVhcDqYYKc5fZ1C_IMKwzw_OvSQmL
Nitu Tiwari,2022,Civil Engineering,Preparing for Competitive Exams,,,Azamgarh,8081586501,nitutiwari462@gmail.com,https://linkedin.com/in/nitutiwari,https://lh3.googleusercontent.com/d/1t-NaCdqYZrUPMl69L7qM9FCME1GILEdr
Shashi Kaushal,2022,Civil Engineering,Working,Software Developer,DeHaat,Gurugram,Azamgarh,9118754203,shashikaushalsingh@gmail.com,https://linkedin.com/in/shashikaushal,https://lh3.googleusercontent.com/d/1OMAhNN5nElt6-XRmzCbgqc47mw8Ex_AU`;

export default function BulkImportPage() {
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const downloadTemplate = () => {
    const blob = new Blob([SAMPLE_CSV], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'alumni_bulk_import_template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileSelect = (selectedFile: File) => {
    const name = selectedFile.name.toLowerCase();
    if (!name.endsWith('.xlsx') && !name.endsWith('.xls') && !name.endsWith('.csv')) {
      setErrorMessage('Please upload a valid Excel (.xlsx, .xls) or CSV file');
      return;
    }
    setErrorMessage(null);
    setFile(selectedFile);
    setImportResult(null);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files.length > 0) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleImport = async () => {
    const token = localStorage.getItem('adminToken');
    if (!token || !file) {
      setErrorMessage('Admin token missing or no file selected');
      return;
    }

    setIsUploading(true);
    setErrorMessage(null);

    try {
      const res = await adminApi.bulkUpload(file, token);
      if (res.success && res.data) {
        setImportResult(res.data);
      } else {
        setErrorMessage(res.error || 'Failed to process bulk upload');
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Bulk import failed');
    } finally {
      setIsUploading(false);
    }
  };

  const clearFile = () => {
    setFile(null);
    setImportResult(null);
    setErrorMessage(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div style={{ padding: '1.5rem 2rem' }}>
      {/* Header */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ color: 'white', fontSize: '1.5rem', fontWeight: '700', marginBottom: '0.25rem' }}>
          Bulk Import Alumni
        </h1>
        <p style={{ color: '#64748b', fontSize: '0.875rem' }}>
          Upload Excel (.xlsx, .xls) or CSV files with photo links to import alumni records into the database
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
            Supported Excel / CSV Columns
          </h3>
          <p style={{ color: '#94a3b8', fontSize: '0.8rem', lineHeight: 1.6 }}>
            Columns: <strong style={{ color: '#e2e8f0' }}>Full Name, Passout Year, Branch, Current Status, Mobile No., Email</strong>
          </p>
          <p style={{ color: '#94a3b8', fontSize: '0.8rem', lineHeight: 1.6, marginTop: '0.25rem' }}>
            Photo Link: <span style={{ color: '#34d399', fontWeight: '500' }}>Cloudinary Direct Link</span> (lh3.googleusercontent.com or Drive link)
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
            Download sample CSV template matching your Excel layout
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
            Download Sample CSV
          </button>
        </motion.div>
      </div>

      {/* Error Message */}
      {errorMessage && (
        <div style={{
          backgroundColor: 'rgba(239, 68, 68, 0.15)',
          border: '1px solid rgba(239, 68, 68, 0.3)',
          borderRadius: '10px',
          padding: '1rem',
          marginBottom: '1.5rem',
          color: '#fca5a5',
          fontSize: '0.875rem',
        }}>
          ⚠️ {errorMessage}
        </div>
      )}

      {/* Upload Drop Zone */}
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
              padding: file ? '1.5rem' : '3.5rem 2rem',
              border: dragActive
                ? '2px dashed #3b82f6'
                : '2px dashed rgba(255,255,255,0.1)',
              textAlign: 'center',
              cursor: file ? 'default' : 'pointer',
              transition: 'all 0.2s',
              marginBottom: '1.5rem',
            }}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])}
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
                  Drop your Excel (.xlsx, .xls) or CSV file here
                </p>
                <p style={{ color: '#64748b', fontSize: '0.8rem' }}>
                  or click to browse • Supports Google Drive & Cloudinary photo links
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
                    <FileSpreadsheet style={{ width: '22px', height: '22px', color: '#34d399' }} />
                  </div>
                  <div style={{ textAlign: 'left' }}>
                    <p style={{ color: 'white', fontSize: '0.9rem', fontWeight: '500' }}>{file.name}</p>
                    <p style={{ color: '#64748b', fontSize: '0.75rem' }}>
                      {(file.size / 1024).toFixed(1)} KB • Ready for upload
                    </p>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                  <button
                    onClick={clearFile}
                    disabled={isUploading}
                    style={{
                      padding: '8px', background: 'rgba(239,68,68,0.15)',
                      border: 'none', borderRadius: '8px', cursor: 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}
                    title="Remove file"
                  >
                    <Trash2 style={{ width: '16px', height: '16px', color: '#f87171' }} />
                  </button>

                  <button
                    onClick={handleImport}
                    disabled={isUploading}
                    style={{
                      padding: '0.6rem 1.5rem',
                      background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
                      border: 'none', borderRadius: '8px', color: 'white',
                      cursor: isUploading ? 'not-allowed' : 'pointer',
                      display: 'flex', alignItems: 'center', gap: '0.5rem',
                      fontSize: '0.85rem', fontWeight: '500',
                    }}
                  >
                    {isUploading ? (
                      <>
                        <Loader2 style={{ width: '16px', height: '16px', animation: 'spin 1s linear infinite' }} />
                        Processing & Uploading Photos...
                      </>
                    ) : (
                      <>
                        <Upload style={{ width: '16px', height: '16px' }} />
                        Start Bulk Import
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      )}

      {/* Import Result Screen */}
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
              background: importResult.errorsCount === 0 ? 'rgba(22,163,74,0.15)' : 'rgba(234,179,8,0.15)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 1.25rem',
            }}>
              {importResult.errorsCount === 0 ? (
                <CheckCircle2 style={{ width: '36px', height: '36px', color: '#86efac' }} />
              ) : (
                <AlertTriangle style={{ width: '36px', height: '36px', color: '#fbbf24' }} />
              )}
            </div>

            <h2 style={{ color: 'white', fontSize: '1.25rem', fontWeight: '600', marginBottom: '0.5rem' }}>
              Bulk Import Complete!
            </h2>
            <p style={{ color: '#94a3b8', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
              {importResult.inserted} new alumni inserted, {importResult.updated} existing records updated
            </p>

            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', marginBottom: '1.5rem' }}>
              <div style={{
                padding: '0.75rem 1.5rem', backgroundColor: 'rgba(22,101,52,0.2)',
                borderRadius: '10px', border: '1px solid rgba(22,163,74,0.3)',
              }}>
                <p style={{ color: '#86efac', fontSize: '1.5rem', fontWeight: '700' }}>{importResult.inserted}</p>
                <p style={{ color: '#86efac', fontSize: '0.75rem' }}>Inserted</p>
              </div>
              <div style={{
                padding: '0.75rem 1.5rem', backgroundColor: 'rgba(59,130,246,0.2)',
                borderRadius: '10px', border: '1px solid rgba(59,130,246,0.3)',
              }}>
                <p style={{ color: '#93c5fd', fontSize: '1.5rem', fontWeight: '700' }}>{importResult.updated}</p>
                <p style={{ color: '#93c5fd', fontSize: '0.75rem' }}>Updated</p>
              </div>
              {importResult.errorsCount > 0 && (
                <div style={{
                  padding: '0.75rem 1.5rem', backgroundColor: 'rgba(153,27,27,0.2)',
                  borderRadius: '10px', border: '1px solid rgba(220,38,38,0.3)',
                }}>
                  <p style={{ color: '#fca5a5', fontSize: '1.5rem', fontWeight: '700' }}>{importResult.errorsCount}</p>
                  <p style={{ color: '#fca5a5', fontSize: '0.75rem' }}>Errors</p>
                </div>
              )}
            </div>

            {/* Error Details */}
            {importResult.errors && importResult.errors.length > 0 && (
              <div style={{
                textAlign: 'left', backgroundColor: '#0f172a', borderRadius: '10px',
                padding: '1rem', marginBottom: '1.25rem', maxHeight: '200px', overflowY: 'auto',
              }}>
                <p style={{ color: '#f87171', fontSize: '0.8rem', fontWeight: '600', marginBottom: '0.5rem' }}>
                  Row Errors:
                </p>
                {importResult.errors.map((err, i) => (
                  <p key={i} style={{ color: '#94a3b8', fontSize: '0.75rem', marginBottom: '0.25rem' }}>
                    • {err.name ? `${err.name}: ` : ''}{err.error || err.message}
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

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
