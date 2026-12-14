import type { Metadata } from 'next';
import ContactPage from '@/components/features/contact/ContactPage';

export const metadata: Metadata = {
  title: 'Contact Us | Official Campus Coordinates & Alumni Desk | Alumni Network',
  description:
    'Contact Savitri Bai Phule Government Polytechnic Azamgarh and Government Polytechnic Bhilihili Azamgarh for alumni registration, verification, and enquiries.',
};

export default function Page() {
  return <ContactPage />;
}
