// services/loanService.ts
import { images } from "@/constants";

export interface LoanProduct {
  id: string;
  title: string;
  description: string;
  shortDescription: string;
  range: {
    min: number;
    max: number;
    currency: string;
  };
  duration: {
    min: number;
    max: number;
    unit: 'days' | 'months' | 'years';
  };
  icon: string; // icon name from your assets
  illustration: any; // require image
  requirements: string[];
  interestRate: number;
  processingFee: number;
  eligibility: {
    minAge: number;
    maxAge: number;
    employmentStatus: string[];
    documents: string[];
  };
  features: string[];
  repaymentOptions: string[];
  category: 'agriculture' | 'livestock' | 'fishery' | 'business' | 'personal';
  popularity: number; // 1-5 stars
  ussdCode: string;
}

export const loanProducts: LoanProduct[] = [
];

export const getLoanProductById = (id: string): LoanProduct | undefined => {
  return loanProducts.find(loan => loan.id === id);
};

export const getLoansByCategory = (category: string): LoanProduct[] => {
  return loanProducts.filter(loan => loan.category === category);
};

export const getPopularLoans = (limit: number = 3): LoanProduct[] => {
  return [...loanProducts]
    .sort((a, b) => b.popularity - a.popularity)
    .slice(0, limit);
};

export default {
  loanProducts,
  getLoanProductById,
  getLoansByCategory,
  getPopularLoans
};