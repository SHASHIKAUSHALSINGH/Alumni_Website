const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;
const E164_REGEX = /^\+[1-9]\d{6,14}$/;

/**
 * Normalize and validate a phone number string.
 * - Defaults country code to +91 (India).
 * - Validates Indian 10-digit mobile numbers when country code is +91.
 * - Preserves and normalizes international phone numbers in E.164 format.
 * - Keeps empty values optional (valid: true, isEmpty: true, e164: '').
 */
const normalizePhone = (raw, defaultCountryCode = '+91') => {
  if (raw === null || raw === undefined) {
    return { e164: '', valid: true, isEmpty: true, isIndianMobile: false };
  }

  const str = String(raw).trim();
  if (!str) {
    return { e164: '', valid: true, isEmpty: true, isIndianMobile: false };
  }

  // Reject any alphabetic or unexpected characters (allow digits, spaces, +, -, (, ), .)
  if (!/^[0-9+\-().\s]+$/.test(str)) {
    return {
      e164: '',
      valid: false,
      isEmpty: false,
      isIndianMobile: false,
      error: 'Phone number contains invalid characters'
    };
  }

  // Replace leading '00' international prefix with '+'
  let cleaned = str.replace(/[\s\-().]/g, '');
  if (cleaned.startsWith('00')) {
    cleaned = `+${cleaned.slice(2)}`;
  }

  // Explicit international prefix '+'
  if (cleaned.startsWith('+')) {
    const plusCount = (cleaned.match(/\+/g) || []).length;
    if (plusCount > 1) {
      return {
        e164: '',
        valid: false,
        isEmpty: false,
        isIndianMobile: false,
        error: 'Invalid phone number format'
      };
    }

    const digits = cleaned.slice(1);
    if (digits.startsWith('91')) {
      let subscriber = digits.slice(2);
      if (subscriber.length === 11 && subscriber.startsWith('0')) {
        subscriber = subscriber.slice(1);
      }
      if (!INDIAN_MOBILE_REGEX.test(subscriber)) {
        return {
          e164: '',
          valid: false,
          isEmpty: false,
          isIndianMobile: false,
          error: 'Please enter a valid 10-digit Indian mobile number'
        };
      }
      return {
        e164: `+91${subscriber}`,
        valid: true,
        isEmpty: false,
        isIndianMobile: true
      };
    }

    const candidate = `+${digits}`;
    if (!E164_REGEX.test(candidate)) {
      return {
        e164: '',
        valid: false,
        isEmpty: false,
        isIndianMobile: false,
        error: 'Please enter a valid international phone number'
      };
    }

    return {
      e164: candidate,
      valid: true,
      isEmpty: false,
      isIndianMobile: false
    };
  }

  // No '+' prefix: digits only
  if (!/^\d+$/.test(cleaned)) {
    return {
      e164: '',
      valid: false,
      isEmpty: false,
      isIndianMobile: false,
      error: 'Invalid phone number format'
    };
  }

  const ccDigits = String(defaultCountryCode || '+91').replace(/\D/g, '') || '91';

  if (ccDigits === '91') {
    let subscriber = cleaned;
    if (subscriber.length === 11 && subscriber.startsWith('0')) {
      subscriber = subscriber.slice(1);
    } else if (subscriber.length === 12 && subscriber.startsWith('91')) {
      subscriber = subscriber.slice(2);
    }

    if (!INDIAN_MOBILE_REGEX.test(subscriber)) {
      return {
        e164: '',
        valid: false,
        isEmpty: false,
        isIndianMobile: false,
        error: 'Please enter a valid 10-digit Indian mobile number'
      };
    }

    return {
      e164: `+91${subscriber}`,
      valid: true,
      isEmpty: false,
      isIndianMobile: true
    };
  }

  const candidate = `+${ccDigits}${cleaned}`;
  if (!E164_REGEX.test(candidate)) {
    return {
      e164: '',
      valid: false,
      isEmpty: false,
      isIndianMobile: false,
      error: 'Please enter a valid phone number'
    };
  }

  return {
    e164: candidate,
    valid: true,
    isEmpty: false,
    isIndianMobile: false
  };
};

module.exports = {
  normalizePhone,
  INDIAN_MOBILE_REGEX,
  E164_REGEX
};
