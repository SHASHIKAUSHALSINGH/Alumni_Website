"use client";

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { CheckCircle2, User, GraduationCap, Briefcase, Loader2, Camera, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { alumniApi } from '@/lib/api';
import { t } from '@/lib/i18n';

type FormData = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  batch: string;
  department: string;
  currentRole: string;
  currentCompany: string;
  location: string;
  linkedin: string;
  bio: string;
};

const batches = Array.from({ length: 20 }, (_, i) => (2005 + i).toString());
const departments = [
  'Computer Science',
  'Mechanical Engineering',
  'Electronics Engineering',
  'Civil Engineering',
  'Electrical Engineering',
  'Chemical Engineering',
  'Physics',
  'Mathematics',
  'Chemistry',
  'Other',
];

export default function RegisterPage() {
  const [step, setStep] = useState(1);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  const { register, handleSubmit, formState: { errors }, trigger, getValues } = useForm<FormData>({
    shouldUnregister: false, // Keep values when fields are unmounted (for multi-step form)
    mode: 'onChange', // Validate on every change to keep state in sync
  });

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

  const nextStep = async () => {
    // Validate current step fields before proceeding
    let fieldsToValidate: Array<keyof FormData> = [];
    
    if (step === 1) {
      fieldsToValidate = ['firstName', 'lastName', 'email'];
    } else if (step === 2) {
      fieldsToValidate = ['batch', 'department'];
    }
    
    const isValid = await trigger(fieldsToValidate);
    if (isValid) {
      setStep(step + 1);
    }
  };

  const onSubmit = async (data: FormData) => {
    setIsLoading(true);
    setError(null);
   
    try {
      // Create FormData for API submission
      const formData = new FormData();
      formData.append('firstName', data.firstName);
      formData.append('lastName', data.lastName);
      formData.append('email', data.email);
      formData.append('phone', data.phone || '');
      formData.append('batch', data.batch);
      formData.append('department', data.department);
      formData.append('currentRole', data.currentRole || '');
      formData.append('currentCompany', data.currentCompany || '');
      formData.append('location', data.location || '');
      formData.append('linkedin', data.linkedin || '');
      formData.append('bio', data.bio || '');

      if (photoFile) {
        formData.append('photo', photoFile);
      }
      
      await alumniApi.submit(formData);
      setIsSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit registration');
    } finally {
      setIsLoading(false);
    }
  };

  const totalSteps = 3;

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
            Your registration has been submitted successfully. We'll review your details and activate your profile within 24 hours. Welcome to the Alumni Network!
          </p>
          <Link href="/">
            <button style={{
              padding: '0.875rem 2rem',
              backgroundColor: '#3b82f6',
              color: 'white',
              fontSize: '1rem',
              fontWeight: '500',
              border: 'none',
              borderRadius: '0.5rem',
              cursor: 'pointer',
              transition: 'background-color 0.2s'
            }}>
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
          <div style={{
            backgroundColor: '#fef2f2',
            border: '1px solid #fecaca',
            borderRadius: '0.5rem',
            padding: '1rem',
            marginBottom: '1.5rem',
            color: '#dc2626',
            fontSize: '0.875rem'
          }}>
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
          <form onSubmit={handleSubmit(onSubmit)}>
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
                      <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>
                        First Name <span style={{ color: '#ef4444' }}>*</span>
                      </label>
                      <input
                        type="text"
                        {...register('firstName', { required: 'First name is required' })}
                        style={{
                          width: '100%',
                          padding: '0.75rem 1rem',
                          backgroundColor: '#f9fafb',
                          border: '1px solid #e5e7eb',
                          borderRadius: '0.5rem',
                          fontSize: '1rem',
                          color: '#374151',
                          outline: 'none',
                          boxSizing: 'border-box'
                        }}
                      />
                      {errors.firstName && (
                        <p style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: '0.25rem' }}>
                          {errors.firstName.message}
                        </p>
                      )}
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>
                        Last Name <span style={{ color: '#ef4444' }}>*</span>
                      </label>
                      <input
                        type="text"
                        {...register('lastName', { required: 'Last name is required' })}
                        style={{
                          width: '100%',
                          padding: '0.75rem 1rem',
                          backgroundColor: '#f9fafb',
                          border: '1px solid #e5e7eb',
                          borderRadius: '0.5rem',
                          fontSize: '1rem',
                          color: '#374151',
                          outline: 'none',
                          boxSizing: 'border-box'
                        }}
                      />
                      {errors.lastName && (
                        <p style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: '0.25rem' }}>
                          {errors.lastName.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <div style={{ marginBottom: '1rem' }}>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>
                      Email Address <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <input
                      type="email"
                      {...register('email', {
                        required: 'Email is required',
                        pattern: {
                          value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                          message: 'Invalid email address',
                        },
                      })}
                      style={{
                        width: '100%',
                        padding: '0.75rem 1rem',
                        backgroundColor: '#f9fafb',
                        border: '1px solid #e5e7eb',
                        borderRadius: '0.5rem',
                        fontSize: '1rem',
                        color: '#374151',
                        outline: 'none',
                        boxSizing: 'border-box'
                      }}
                    />
                    {errors.email && (
                      <p style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: '0.25rem' }}>
                        {errors.email.message}
                      </p>
                    )}
                  </div>

                  <div style={{ marginBottom: '1.5rem' }}>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      {...register('phone')}
                      placeholder="+1 234 567 8900"
                      style={{
                        width: '100%',
                        padding: '0.75rem 1rem',
                        backgroundColor: '#f9fafb',
                        border: '1px solid #e5e7eb',
                        borderRadius: '0.5rem',
                        fontSize: '1rem',
                        color: '#374151',
                        outline: 'none',
                        boxSizing: 'border-box'
                      }}
                    />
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

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>
                        Batch/Year of Graduation <span style={{ color: '#ef4444' }}>*</span>
                      </label>
                      <select
                        {...register('batch', { required: 'Batch is required' })}
                        style={{
                          width: '100%',
                          padding: '0.75rem 1rem',
                          backgroundColor: '#f9fafb',
                          border: '1px solid #e5e7eb',
                          borderRadius: '0.5rem',
                          fontSize: '1rem',
                          color: '#374151',
                          outline: 'none',
                          cursor: 'pointer',
                          boxSizing: 'border-box'
                        }}
                      >
                        <option value="">Select batch</option>
                        {batches.map((year) => (
                          <option key={year} value={year}>{year}</option>
                        ))}
                      </select>
                      {errors.batch && (
                        <p style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: '0.25rem' }}>
                          {errors.batch.message}
                        </p>
                      )}
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>
                        Department <span style={{ color: '#ef4444' }}>*</span>
                      </label>
                      <select
                        {...register('department', { required: 'Department is required' })}
                        style={{
                          width: '100%',
                          padding: '0.75rem 1rem',
                          backgroundColor: '#f9fafb',
                          border: '1px solid #e5e7eb',
                          borderRadius: '0.5rem',
                          fontSize: '1rem',
                          color: '#374151',
                          outline: 'none',
                          cursor: 'pointer',
                          boxSizing: 'border-box'
                        }}
                      >
                        <option value="">Select department</option>
                        {departments.map((dept) => (
                          <option key={dept} value={dept}>{dept}</option>
                        ))}
                      </select>
                      {errors.department && (
                        <p style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: '0.25rem' }}>
                          {errors.department.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <div style={{ marginBottom: '1.5rem' }}>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>
                      Tell us about yourself
                    </label>
                    <textarea
                      {...register('bio')}
                      rows={4}
                      placeholder="Share your memories, achievements, or what you're currently working on..."
                      style={{
                        width: '100%',
                        padding: '0.75rem 1rem',
                        backgroundColor: '#f9fafb',
                        border: '1px solid #e5e7eb',
                        borderRadius: '0.5rem',
                        fontSize: '1rem',
                        color: '#374151',
                        outline: 'none',
                        resize: 'vertical',
                        fontFamily: 'inherit',
                        boxSizing: 'border-box'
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
                      <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>
                        Current Role
                      </label>
                      <input
                        type="text"
                        {...register('currentRole')}
                        placeholder="e.g., Software Engineer"
                        style={{
                          width: '100%',
                          padding: '0.75rem 1rem',
                          backgroundColor: '#f9fafb',
                          border: '1px solid #e5e7eb',
                          borderRadius: '0.5rem',
                          fontSize: '1rem',
                          color: '#374151',
                          outline: 'none',
                          boxSizing: 'border-box'
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>
                        Current Company
                      </label>
                      <input
                        type="text"
                        {...register('currentCompany')}
                        placeholder="e.g., Google"
                        style={{
                          width: '100%',
                          padding: '0.75rem 1rem',
                          backgroundColor: '#f9fafb',
                          border: '1px solid #e5e7eb',
                          borderRadius: '0.5rem',
                          fontSize: '1rem',
                          color: '#374151',
                          outline: 'none',
                          boxSizing: 'border-box'
                        }}
                      />
                    </div>
                  </div>

                  <div style={{ marginBottom: '1rem' }}>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>
                      Current Location
                    </label>
                    <input
                      type="text"
                      {...register('location')}
                      placeholder="e.g., San Francisco, USA"
                      style={{
                        width: '100%',
                        padding: '0.75rem 1rem',
                        backgroundColor: '#f9fafb',
                        border: '1px solid #e5e7eb',
                        borderRadius: '0.5rem',
                        fontSize: '1rem',
                        color: '#374151',
                        outline: 'none',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>

                  <div style={{ marginBottom: '1.5rem' }}>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>
                      LinkedIn Profile URL
                    </label>
                    <input
                      type="url"
                      {...register('linkedin')}
                      placeholder="https://linkedin.com/in/yourprofile"
                      style={{
                        width: '100%',
                        padding: '0.75rem 1rem',
                        backgroundColor: '#f9fafb',
                        border: '1px solid #e5e7eb',
                        borderRadius: '0.5rem',
                        fontSize: '1rem',
                        color: '#374151',
                        outline: 'none',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Navigation Buttons */}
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
                  type="button"
                  onClick={() => setStep(step - 1)}
                  style={{
                    padding: '0.75rem 1.5rem',
                    backgroundColor: 'white',
                    color: '#374151',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    border: '1px solid #d1d5db',
                    borderRadius: '0.5rem',
                    cursor: 'pointer',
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
