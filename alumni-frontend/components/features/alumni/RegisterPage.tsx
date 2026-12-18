"use client";

import { useState, useEffect, useRef, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { CheckCircle2, User, GraduationCap, Briefcase, Loader2, Camera, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { alumniApi, institutionApi } from '@/lib/api';
import { t } from '@/lib/i18n';
import type { Department, Institution } from '@/types';

type FormValues = {
  firstName: string;
  lastName: string;
  email: string;
  countryCode: string;
  phone: string;
  institutionId: string;
  batch: string;
  departmentId: string;
  currentRole: string;
  currentCompany: string;
  employmentSector: string;
  location: string;
  linkedin: string;
  skills: string;
  availableForMentorship: boolean;
  availableForReferrals: boolean;
  availableForGuestLecture: boolean;
  allowContactRequests: boolean;
  bio: string;
};

const COUNTRY_CODES = [
  { code: '+91', label: '+91 (IN)' },
  { code: '+1', label: '+1 (US/CA)' },
  { code: '+44', label: '+44 (UK)' },
  { code: '+971', label: '+971 (UAE)' },
  { code: '+61', label: '+61 (AU)' },
  { code: '+65', label: '+65 (SG)' },
  { code: '+49', label: '+49 (DE)' },
  { code: '+81', label: '+81 (JP)' },
];

function createSubmissionKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `reg-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

function validatePhoneInput(raw: string, countryCode: string): true | string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return true; // Phone remains optional

  if (!/^[0-9+\-().\s]+$/.test(trimmed)) {
    return 'Phone number contains invalid characters';
  }

  let cleaned = trimmed.replace(/[\s\-().]/g, '');
  if (cleaned.startsWith('00')) {
    cleaned = `+${cleaned.slice(2)}`;
  }

  if (cleaned.startsWith('+')) {
    const digits = cleaned.slice(1);
    if (digits.startsWith('91')) {
      let sub = digits.slice(2);
      if (sub.length === 11 && sub.startsWith('0')) sub = sub.slice(1);
      return /^[6-9]\d{9}$/.test(sub) || 'Please enter a valid 10-digit Indian mobile number';
    }
    return /^\+[1-9]\d{6,14}$/.test(cleaned) || 'Please enter a valid international phone number';
  }

  if ((countryCode || '+91') === '+91') {
    let sub = cleaned;
    if (sub.length === 11 && sub.startsWith('0')) sub = sub.slice(1);
    else if (sub.length === 12 && sub.startsWith('91')) sub = sub.slice(2);
    return /^[6-9]\d{9}$/.test(sub) || 'Please enter a valid 10-digit Indian mobile number';
  }

  const ccDigits = (countryCode || '').replace(/\D/g, '');
  return /^\+[1-9]\d{6,14}$/.test(`+${ccDigits}${cleaned}`) || 'Please enter a valid phone number';
}

interface RegisterPageProps {
  initialInstitutionSlug?: string;
}

export default function RegisterPage({ initialInstitutionSlug }: RegisterPageProps = {}) {
  const [step, setStep] = useState(1);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [isLoadingInstitutions, setIsLoadingInstitutions] = useState(true);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [isLoadingDepartments, setIsLoadingDepartments] = useState(false);

  const submittingRef = useRef(false);
  const submissionKeyRef = useRef<string>(createSubmissionKey());
  const hasAppliedPreselectRef = useRef(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    trigger,
    getValues,
    setValue,
    watch,
  } = useForm<FormValues>({
    shouldUnregister: false,
    mode: 'onChange',
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      countryCode: '+91',
      phone: '',
      institutionId: '',
      batch: '',
      departmentId: '',
      currentRole: '',
      currentCompany: '',
      employmentSector: '',
      location: '',
      linkedin: '',
      skills: '',
      availableForMentorship: false,
      availableForReferrals: false,
      availableForGuestLecture: false,
      allowContactRequests: false,
      bio: '',
    },
  });

  const selectedInstitutionId = watch('institutionId');
  const selectedInstitution = useMemo(
    () => institutions.find((inst) => inst._id === selectedInstitutionId) || null,
    [institutions, selectedInstitutionId]
  );

  // Dynamically generate graduation years from selected institution's history to current year (descending)
  const batches = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const minYear = selectedInstitution?.establishedYear || 1963;
    const length = Math.max(currentYear - minYear + 1, 1);
    return Array.from({ length }, (_, i) => String(currentYear - i));
  }, [selectedInstitution]);

  // Fetch active institutions on mount and preselect if initiated from an institution page
  useEffect(() => {
    const controller = new AbortController();
    setIsLoadingInstitutions(true);

    institutionApi
      .list(controller.signal)
      .then((res) => {
        const list = res.data || [];
        setInstitutions(list);

        if (initialInstitutionSlug && !hasAppliedPreselectRef.current) {
          const normalized = initialInstitutionSlug.trim().toLowerCase();
          const matched = list.find(
            (inst) =>
              inst.slug.toLowerCase() === normalized ||
              (inst.legacyKey && inst.legacyKey.toLowerCase() === normalized) ||
              inst._id === initialInstitutionSlug
          );
          if (matched && !getValues('institutionId')) {
            hasAppliedPreselectRef.current = true;
            setValue('institutionId', matched._id, { shouldValidate: false });
          }
        }
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          setError('Unable to load institutions. Please refresh and try again.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoadingInstitutions(false);
        }
      });

    return () => controller.abort();
  }, [initialInstitutionSlug, getValues, setValue]);

  // Fetch departments when selected institution changes and reset incompatible selections
  useEffect(() => {
    if (!selectedInstitution) {
      setDepartments([]);
      if (getValues('departmentId')) {
        setValue('departmentId', '', { shouldValidate: false });
      }
      return;
    }

    // Reset incompatible batch if older than newly selected institution's established year
    const currentBatch = getValues('batch');
    if (currentBatch && Number.parseInt(currentBatch, 10) < selectedInstitution.establishedYear) {
      setValue('batch', '', { shouldValidate: false });
    }

    const controller = new AbortController();
    setIsLoadingDepartments(true);

    institutionApi
      .getDepartments(selectedInstitution.slug, {
        forRegistration: true,
        signal: controller.signal,
      })
      .then((res) => {
        const list = res.data || [];
        setDepartments(list);

        const currentDeptId = getValues('departmentId');
        if (currentDeptId && !list.some((d) => d._id === currentDeptId)) {
          setValue('departmentId', '', { shouldValidate: false });
        }
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          setDepartments([]);
          setError('Unable to load departments for the selected institution.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoadingDepartments(false);
        }
      });

    return () => controller.abort();
  }, [selectedInstitution, getValues, setValue]);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setError('Photo size should be less than 5MB');
      return;
    }

    setError(null);
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setPhotoPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const removePhoto = () => {
    setPhotoFile(null);
    setPhotoPreview(null);
  };

  const totalSteps = 3;

  const nextStep = async (e?: React.MouseEvent<HTMLButtonElement>) => {
    e?.preventDefault();
    e?.stopPropagation();

    let fieldsToValidate: Array<keyof FormValues> = [];

    if (step === 1) {
      fieldsToValidate = ['firstName', 'lastName', 'email', 'phone'];
    } else if (step === 2) {
      fieldsToValidate = ['institutionId', 'batch', 'departmentId'];
    }

    const isValid = await trigger(fieldsToValidate);
    if (isValid) {
      setError(null);
      setStep((prev) => Math.min(prev + 1, totalSteps));
    }
  };

  const handleFormKeyDown = (e: React.KeyboardEvent<HTMLFormElement>) => {
    if (step < totalSteps && e.key === 'Enter') {
      const targetTag = (e.target as HTMLElement)?.tagName;
      if (targetTag !== 'TEXTAREA') {
        e.preventDefault();
        void nextStep();
      }
    }
  };

  const onSubmit = async (data: FormValues) => {
    // Synchronous guard against intermediate steps or rapid double-clicks
    if (step < totalSteps) {
      await nextStep();
      return;
    }
    if (submittingRef.current) return;

    // Validate all required fields across earlier steps before final submission
    const allValid = await trigger([
      'firstName',
      'lastName',
      'email',
      'phone',
      'institutionId',
      'batch',
      'departmentId',
    ]);
    if (!allValid) return;

    submittingRef.current = true;
    setIsLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('firstName', data.firstName.trim());
      formData.append('lastName', data.lastName.trim());
      formData.append('email', data.email.trim());
      formData.append('countryCode', data.countryCode || '+91');
      formData.append('phone', (data.phone || '').trim());
      formData.append('institutionId', data.institutionId);
      formData.append('batch', data.batch);
      formData.append('departmentId', data.departmentId);
      formData.append('currentRole', (data.currentRole || '').trim());
      formData.append('currentCompany', (data.currentCompany || '').trim());
      if (data.employmentSector) formData.append('employmentSector', data.employmentSector);
      formData.append('location', (data.location || '').trim());
      formData.append('linkedin', (data.linkedin || '').trim());
      if ((data.skills || '').trim()) formData.append('skills', data.skills.trim());
      formData.append('availableForMentorship', String(Boolean(data.availableForMentorship)));
      formData.append('availableForReferrals', String(Boolean(data.availableForReferrals)));
      formData.append('availableForGuestLecture', String(Boolean(data.availableForGuestLecture)));
      formData.append('allowContactRequests', String(Boolean(data.allowContactRequests)));
      formData.append('bio', (data.bio || '').trim());
      formData.append('submissionKey', submissionKeyRef.current);

      if (photoFile) {
        formData.append('photo', photoFile);
      }

      await alumniApi.submit(formData);
      setIsSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit registration');
    } finally {
      submittingRef.current = false;
      setIsLoading(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    if (step < totalSteps) {
      e.preventDefault();
      void nextStep();
      return;
    }
    void handleSubmit(onSubmit)(e);
  };

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '0.75rem 1rem',
    backgroundColor: '#f9fafb',
    border: '1px solid #e5e7eb',
    borderRadius: '0.5rem',
    fontSize: '1rem',
    color: '#374151',
    outline: 'none',
    boxSizing: 'border-box',
  };

  // Success Screen
  if (isSubmitted) {
    return (
      <div style={{
        minHeight: '100vh',
        backgroundColor: '#f9fafb',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem 1rem'
      }}>
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          style={{
            backgroundColor: 'white',
            borderRadius: '1rem',
            padding: '3rem',
            maxWidth: '500px',
            width: '100%',
            textAlign: 'center',
            boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
            border: '1px solid #e5e7eb'
          }}
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
          >
            <div style={{
              width: '80px',
              height: '80px',
              borderRadius: '50%',
              backgroundColor: '#dcfce7',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1.5rem'
            }}>
              <CheckCircle2 style={{ width: '48px', height: '48px', color: '#22c55e' }} />
            </div>
          </motion.div>
          <h2 style={{
            fontSize: '1.75rem',
            fontWeight: '600',
            color: '#111827',
            marginBottom: '1rem'
          }}>
            Thank You for Filling the Form!
          </h2>
          <p style={{
            color: '#6b7280',
            fontSize: '1rem',
            lineHeight: '1.6',
            marginBottom: '2rem'
          }}>
            Your registration has been submitted successfully. Our administration team will review your details and activate your profile once verified. Welcome to the Alumni Network!
          </p>
          <Link href="/">
            <button
              type="button"
              style={{
                padding: '0.875rem 2rem',
                backgroundColor: '#3b82f6',
                color: 'white',
                fontSize: '1rem',
                fontWeight: '500',
                border: 'none',
                borderRadius: '0.5rem',
                cursor: 'pointer',
                transition: 'background-color 0.2s'
              }}
            >
              Return to Home
            </button>
          </Link>
        </motion.div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f9fafb', paddingTop: '3rem', paddingBottom: '3rem' }}>
      <div style={{ maxWidth: '700px', margin: '0 auto', padding: '0 1rem' }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <h1 style={{
            fontSize: '2rem',
            fontWeight: '600',
            color: '#111827',
            marginBottom: '0.5rem'
          }}>
            {t('register.title')}
          </h1>
          <p style={{ color: '#6b7280', fontSize: '1rem' }}>
            {t('register.subtitle')}
          </p>
        </div>

        {/* Error Display */}
        {error && (
          <div
            role="alert"
            style={{
              backgroundColor: '#fef2f2',
              border: '1px solid #fecaca',
              borderRadius: '0.5rem',
              padding: '1rem',
              marginBottom: '1.5rem',
              color: '#dc2626',
              fontSize: '0.875rem'
            }}
          >
            {error}
          </div>
        )}

        {/* Progress Indicator */}
        <div style={{ marginBottom: '2rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0' }}>
            {[1, 2, 3].map((s, index) => (
              <div key={s} style={{ display: 'flex', alignItems: 'center' }}>
                <div
                  style={{
                    width: '2.5rem',
                    height: '2.5rem',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1rem',
                    fontWeight: '600',
                    backgroundColor: s <= step ? '#3b82f6' : '#e5e7eb',
                    color: s <= step ? 'white' : '#9ca3af',
                    transition: 'all 0.3s'
                  }}
                >
                  {s}
                </div>
                {index < totalSteps - 1 && (
                  <div
                    style={{
                      width: '4rem',
                      height: '2px',
                      backgroundColor: s < step ? '#3b82f6' : '#e5e7eb',
                      transition: 'background-color 0.3s'
                    }}
                  />
                )}
              </div>
            ))}
          </div>
          <div style={{
            display: 'flex',
            justifyContent: 'center',
            gap: '3rem',
            marginTop: '0.75rem'
          }}>
            <span style={{
              fontSize: '0.875rem',
              color: step === 1 ? '#3b82f6' : '#6b7280',
              fontWeight: step === 1 ? '500' : '400'
            }}>
              Personal Info
            </span>
            <span style={{
              fontSize: '0.875rem',
              color: step === 2 ? '#3b82f6' : '#6b7280',
              fontWeight: step === 2 ? '500' : '400'
            }}>
              Academic Details
            </span>
            <span style={{
              fontSize: '0.875rem',
              color: step === 3 ? '#3b82f6' : '#6b7280',
              fontWeight: step === 3 ? '500' : '400'
            }}>
              Professional Info
            </span>
          </div>
        </div>

        {/* Form Card */}
        <div style={{
          backgroundColor: 'white',
          borderRadius: '1rem',
          padding: '2rem',
          boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
          border: '1px solid #e5e7eb'
        }}>
          <form onSubmit={handleFormSubmit} onKeyDown={handleFormKeyDown} noValidate>
            <AnimatePresence mode="wait">
              {/* Step 1: Personal Information */}
              {step === 1 && (
                <motion.div
                  key="step1"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
                    <User style={{ width: '1.5rem', height: '1.5rem', color: '#6b7280' }} />
                    <h2 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#111827' }}>
                      Personal Information
                    </h2>
                  </div>

                  {/* Profile Picture Upload */}
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '1.75rem' }}>
                    <div style={{ position: 'relative', width: '100px', height: '100px', marginBottom: '0.5rem' }}>
                      <div style={{
                        width: '100px',
                        height: '100px',
                        borderRadius: '50%',
                        backgroundColor: '#f3f4f6',
                        border: '2px dashed #3b82f6',
                        overflow: 'hidden',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        position: 'relative'
                      }}>
                        {photoPreview ? (
                          <img
                            src={photoPreview}
                            alt="Profile Preview"
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                        ) : (
                          <User style={{ width: '48px', height: '48px', color: '#9ca3af' }} />
                        )}
                      </div>

                      <label
                        htmlFor="photo-upload"
                        style={{
                          position: 'absolute',
                          bottom: '0',
                          right: '0',
                          backgroundColor: '#3b82f6',
                          color: 'white',
                          borderRadius: '50%',
                          width: '32px',
                          height: '32px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          boxShadow: '0 2px 6px rgba(0,0,0,0.15)',
                          transition: 'background-color 0.2s'
                        }}
                        title="Upload profile photo"
                      >
                        <Camera style={{ width: '16px', height: '16px' }} />
                      </label>

                      <input
                        id="photo-upload"
                        type="file"
                        accept="image/png, image/jpeg, image/jpg, image/webp"
                        onChange={handlePhotoChange}
                        style={{ display: 'none' }}
                      />
                    </div>

                    <span style={{ fontSize: '0.875rem', color: '#4b5563', fontWeight: '500' }}>
                      Profile Photo <span style={{ fontSize: '0.75rem', color: '#9ca3af', fontWeight: '400' }}>(Optional, Max 5MB)</span>
                    </span>

                    {photoPreview && (
                      <button
                        type="button"
                        onClick={removePhoto}
                        style={{
                          marginTop: '0.35rem',
                          fontSize: '0.75rem',
                          color: '#ef4444',
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.25rem'
                        }}
                      >
                        <X style={{ width: '12px', height: '12px' }} /> Remove Photo
                      </button>
                    )}
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                    <div>
                      <label htmlFor="reg-firstName" style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>
                        First Name <span style={{ color: '#ef4444' }}>*</span>
                      </label>
                      <input
                        id="reg-firstName"
                        type="text"
                        {...register('firstName', { required: 'First name is required' })}
                        style={inputStyle}
                      />
                      {errors.firstName && (
                        <p style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: '0.25rem' }}>
                          {errors.firstName.message}
                        </p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="reg-lastName" style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>
                        Last Name <span style={{ color: '#ef4444' }}>*</span>
                      </label>
                      <input
                        id="reg-lastName"
                        type="text"
                        {...register('lastName', { required: 'Last name is required' })}
                        style={inputStyle}
                      />
                      {errors.lastName && (
                        <p style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: '0.25rem' }}>
                          {errors.lastName.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <div style={{ marginBottom: '1rem' }}>
                    <label htmlFor="reg-email" style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>
                      Email Address <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      {...register('email', {
                        required: 'Email is required',
                        pattern: {
                          value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                          message: 'Invalid email address',
                        },
                      })}
                      style={inputStyle}
                    />
                    {errors.email && (
                      <p style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: '0.25rem' }}>
                        {errors.email.message}
                      </p>
                    )}
                  </div>

                  <div style={{ marginBottom: '1.5rem' }}>
                    <label htmlFor="reg-phone" style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>
                      Phone Number
                    </label>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <select
                        aria-label="Country Code"
                        {...register('countryCode', {
                          onChange: () => {
                            if (getValues('phone')) void trigger('phone');
                          },
                        })}
                        style={{
                          ...inputStyle,
                          width: '130px',
                          flexShrink: 0,
                          cursor: 'pointer',
                        }}
                      >
                        {COUNTRY_CODES.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                      <input
                        id="reg-phone"
                        type="tel"
                        {...register('phone', {
                          validate: (val) => validatePhoneInput(val, getValues('countryCode')),
                        })}
                        placeholder="98765 43210"
                        style={inputStyle}
                      />
                    </div>
                    {errors.phone && (
                      <p style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: '0.25rem' }}>
                        {errors.phone.message}
                      </p>
                    )}
                  </div>
                </motion.div>
              )}

              {/* Step 2: Academic Details */}
              {step === 2 && (
                <motion.div
                  key="step2"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
                    <GraduationCap style={{ width: '1.5rem', height: '1.5rem', color: '#6b7280' }} />
                    <h2 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#111827' }}>
                      Academic Details
                    </h2>
                  </div>

                  {/* Institution Selection */}
                  <div style={{ marginBottom: '1rem' }}>
                    <label htmlFor="reg-institution" style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>
                      Institution <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <select
                      id="reg-institution"
                      disabled={isLoadingInstitutions}
                      {...register('institutionId', { required: 'Institution is required' })}
                      style={{
                        ...inputStyle,
                        cursor: isLoadingInstitutions ? 'wait' : 'pointer',
                      }}
                    >
                      <option value="">
                        {isLoadingInstitutions ? 'Loading institutions...' : 'Select institution'}
                      </option>
                      {institutions.map((inst) => (
                        <option key={inst._id} value={inst._id}>
                          {inst.name}
                        </option>
                      ))}
                    </select>
                    {errors.institutionId && (
                      <p style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: '0.25rem' }}>
                        {errors.institutionId.message}
                      </p>
                    )}
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                    <div>
                      <label htmlFor="reg-batch" style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>
                        Batch/Year of Graduation <span style={{ color: '#ef4444' }}>*</span>
                      </label>
                      <select
                        id="reg-batch"
                        {...register('batch', { required: 'Batch is required' })}
                        style={{
                          ...inputStyle,
                          cursor: 'pointer',
                        }}
                      >
                        <option value="">Select batch</option>
                        {batches.map((year) => (
                          <option key={year} value={year}>
                            {year}
                          </option>
                        ))}
                      </select>
                      {errors.batch && (
                        <p style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: '0.25rem' }}>
                          {errors.batch.message}
                        </p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="reg-department" style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>
                        Department <span style={{ color: '#ef4444' }}>*</span>
                      </label>
                      <select
                        id="reg-department"
                        disabled={!selectedInstitutionId || isLoadingDepartments}
                        {...register('departmentId', { required: 'Department is required' })}
                        style={{
                          ...inputStyle,
                          cursor: !selectedInstitutionId ? 'not-allowed' : 'pointer',
                        }}
                      >
                        <option value="">
                          {!selectedInstitutionId
                            ? 'Select institution first'
                            : isLoadingDepartments
                              ? 'Loading departments...'
                              : 'Select department'}
                        </option>
                        {departments.map((dept) => (
                          <option key={dept._id} value={dept._id}>
                            {dept.name}
                          </option>
                        ))}
                      </select>
                      {errors.departmentId && (
                        <p style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: '0.25rem' }}>
                          {errors.departmentId.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <div style={{ marginBottom: '1.5rem' }}>
                    <label htmlFor="reg-bio" style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>
                      Tell us about yourself
                    </label>
                    <textarea
                      id="reg-bio"
                      {...register('bio')}
                      rows={4}
                      placeholder="Share your memories, achievements, or what you're currently working on..."
                      style={{
                        ...inputStyle,
                        resize: 'vertical',
                        fontFamily: 'inherit',
                      }}
                    />
                  </div>
                </motion.div>
              )}

              {/* Step 3: Professional Information */}
              {step === 3 && (
                <motion.div
                  key="step3"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
                    <Briefcase style={{ width: '1.5rem', height: '1.5rem', color: '#6b7280' }} />
                    <h2 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#111827' }}>
                      Professional Information
                    </h2>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                    <div>
                      <label htmlFor="reg-role" style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>
                        Current Role
                      </label>
                      <input
                        id="reg-role"
                        type="text"
                        {...register('currentRole')}
                        placeholder="e.g., Junior Engineer / Student"
                        style={inputStyle}
                      />
                    </div>

                    <div>
                      <label htmlFor="reg-company" style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>
                        Current Company
                      </label>
                      <input
                        id="reg-company"
                        type="text"
                        {...register('currentCompany')}
                        placeholder="e.g., UPPWD / L&T"
                        style={inputStyle}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                    <div>
                      <label htmlFor="reg-sector" style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>
                        Employment Sector
                      </label>
                      <select
                        id="reg-sector"
                        {...register('employmentSector')}
                        style={{ ...inputStyle, cursor: 'pointer' }}
                      >
                        <option value="">Select sector (optional)</option>
                        <option value="GOVERNMENT">Government</option>
                        <option value="PSU">PSU</option>
                        <option value="PRIVATE">Private</option>
                        <option value="BUSINESS">Business</option>
                        <option value="SELF_EMPLOYED">Self Employed</option>
                        <option value="HIGHER_EDUCATION">Higher Education</option>
                        <option value="JOB_SEEKING">Job Seeking</option>
                        <option value="RETIRED">Retired</option>
                        <option value="OTHER">Other</option>
                      </select>
                    </div>

                    <div>
                      <label htmlFor="reg-location" style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>
                        Current Location
                      </label>
                      <input
                        id="reg-location"
                        type="text"
                        {...register('location')}
                        placeholder="e.g., Lucknow, Uttar Pradesh"
                        style={inputStyle}
                      />
                    </div>
                  </div>

                  <div style={{ marginBottom: '1rem' }}>
                    <label htmlFor="reg-skills" style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>
                      Skills (Comma-separated, Optional)
                    </label>
                    <input
                      id="reg-skills"
                      type="text"
                      {...register('skills')}
                      placeholder="e.g., AutoCAD, Civil Surveying, Power Systems"
                      style={inputStyle}
                    />
                  </div>

                  <div style={{ marginBottom: '1.25rem' }}>
                    <label htmlFor="reg-linkedin" style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>
                      LinkedIn Profile URL
                    </label>
                    <input
                      id="reg-linkedin"
                      type="url"
                      {...register('linkedin', {
                        validate: (val) => {
                          const trimmed = (val || '').trim();
                          if (!trimmed) return true;
                          return /^https?:\/\/\S+$/i.test(trimmed) || 'Please enter a valid URL starting with http:// or https://';
                        },
                      })}
                      placeholder="https://linkedin.com/in/yourprofile"
                      style={inputStyle}
                    />
                    {errors.linkedin && (
                      <p style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: '0.25rem' }}>
                        {errors.linkedin.message}
                      </p>
                    )}
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem', marginBottom: '1.5rem', backgroundColor: '#f9fafb', padding: '0.875rem', borderRadius: '0.5rem', border: '1px solid #e5e7eb' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', color: '#374151', cursor: 'pointer' }}>
                      <input type="checkbox" {...register('availableForMentorship')} />
                      <span>Available for Mentorship</span>
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', color: '#374151', cursor: 'pointer' }}>
                      <input type="checkbox" {...register('availableForReferrals')} />
                      <span>Available for Referrals</span>
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', color: '#374151', cursor: 'pointer' }}>
                      <input type="checkbox" {...register('availableForGuestLecture')} />
                      <span>Available for Guest Lectures</span>
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', color: '#374151', cursor: 'pointer' }}>
                      <input type="checkbox" {...register('allowContactRequests')} />
                      <span>Allow Contact Requests</span>
                    </label>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Navigation Buttons — explicitly keyed so React never reuses DOM button between Next and Submit */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginTop: '1.5rem',
              paddingTop: '1.5rem',
              borderTop: '1px solid #e5e7eb'
            }}>
              {step > 1 ? (
                <button
                  key="btn-prev"
                  type="button"
                  disabled={isLoading}
                  onClick={() => setStep((prev) => Math.max(prev - 1, 1))}
                  style={{
                    padding: '0.75rem 1.5rem',
                    backgroundColor: 'white',
                    color: '#374151',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    border: '1px solid #d1d5db',
                    borderRadius: '0.5rem',
                    cursor: isLoading ? 'not-allowed' : 'pointer',
                    transition: 'all 0.2s'
                  }}
                >
                  Previous
                </button>
              ) : (
                <div />
              )}

              {step < totalSteps ? (
                <button
                  key="btn-next"
                  type="button"
                  onClick={nextStep}
                  style={{
                    padding: '0.75rem 1.5rem',
                    backgroundColor: '#3b82f6',
                    color: 'white',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    border: 'none',
                    borderRadius: '0.5rem',
                    cursor: 'pointer',
                    transition: 'background-color 0.2s'
                  }}
                >
                  Next
                </button>
              ) : (
                <button
                  key="btn-submit"
                  type="submit"
                  disabled={isLoading}
                  style={{
                    padding: '0.75rem 1.5rem',
                    backgroundColor: isLoading ? '#93c5fd' : '#3b82f6',
                    color: 'white',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    border: 'none',
                    borderRadius: '0.5rem',
                    cursor: isLoading ? 'not-allowed' : 'pointer',
                    transition: 'background-color 0.2s',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}
                >
                  {isLoading && <Loader2 style={{ width: '1rem', height: '1rem', animation: 'spin 1s linear infinite' }} />}
                  {isLoading ? 'Submitting...' : 'Complete Registration'}
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
