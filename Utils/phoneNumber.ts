export const validatePhone = (phone: string) => {
    const cleaned = phone.replace(/\D/g, '');

    if (!cleaned) {
        return { isValid: false, error: 'Phone number is required' };
    }

    // Usually local phone numbers are 9 or 10 digits depending on the country
    if (cleaned.length < 7 || cleaned.length > 15) {
        return { isValid: false, error: 'Invalid phone number length' };
    }

    return { isValid: true, error: '' };
};

export const formatPhone = (phone: string) => {
    const cleaned = phone.replace(/\D/g, '');
    if (cleaned.length > 6) {
        return `${cleaned.slice(0, 3)} ${cleaned.slice(3, 6)} ${cleaned.slice(6)}`;
    } else if (cleaned.length > 3) {
        return `${cleaned.slice(0, 3)} ${cleaned.slice(3)}`;
    }
    return cleaned;
};

// Map countries to their default codes
const countryCodes: Record<string, string> = {
    'Kenya': '254',
    'Somalia': '252',
};

// Format phone for API using explicit country code
export const formatPhoneForAPI = (phone: string, countryCode: string) => {
    const cleaned = phone.replace(/\D/g, '');

    // If phone already starts with the country code, return as is
    if (cleaned.startsWith(countryCode)) {
        return cleaned;
    }

    // If it starts with 0, replace it with the country code
    if (cleaned.startsWith('0')) {
        return countryCode + cleaned.slice(1);
    }

    // Otherwise just prepend the country code
    return countryCode + cleaned;
};