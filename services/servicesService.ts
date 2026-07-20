export interface Service {
    id: string;
    title: string;
    shortDescription: string;
    description: string;
    category:
        | "savings"
        | "investment"
        | "support"
        | "consultation"
        | "education"
        | "group"
        | "calculator";
    icon: string;
    color: string;
    howItWorks: string[];
    features: string[];
    requirements?: string[];
    eligibility?: string[];
    minAmount?: number;
    maxAmount?: number;
    savingsPeriod?: string;
    profitRate?: string;
    ussdCode: string;
    featured: boolean;
    shariahCompliant: boolean;
    hasCalculator?: boolean;
    hasForm?: boolean;
    hasBeneficiaries?: boolean;
    hasSchedule?: boolean;
}

export const services: Service[] = [];

export const getServiceById = (id: string): Service | undefined => {
    return services.find((service) => service.id === id);
};

export const getServicesByCategory = (category: string): Service[] => {
    return services.filter((service) => service.category === category);
};

export const getFeaturedServices = (): Service[] => {
    return services.filter((service) => service.featured);
};

export const getServicesWithCalculator = (): Service[] => {
    return services.filter((service) => service.hasCalculator);
};

export default {
    services,
    getServiceById,
    getServicesByCategory,
    getFeaturedServices,
    getServicesWithCalculator
};
