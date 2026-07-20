import AsyncStorage from '@react-native-async-storage/async-storage';

export interface UserTier {
  level: 1 | 2;
  upgradedAt?: string;
  benefits: string[];
  limits: {
    dailyTransfer: number;
    maxTransaction: number;
    monthlyLimit: number;
  };
}

class UserTierService {
  private static readonly TIER_KEY = '@user_tier_level';
  
  // Default Level 1 tier
  static readonly TIER_1: UserTier = {
    level: 1,
    benefits: [
      'Basic account features',
      'Standard transaction limits',
      'Email support'
    ],
    limits: {
      dailyTransfer: 50000,
      maxTransaction: 10000,
      monthlyLimit: 300000
    }
  };
  
  // Level 2 tier
  static readonly TIER_2: UserTier = {
    level: 2,
    benefits: [
      'Higher transaction limits',
      'Priority customer support',
      'Premium features access',
      'Enhanced security',
      'Exclusive offers'
    ],
    limits: {
      dailyTransfer: 200000,
      maxTransaction: 50000,
      monthlyLimit: 1500000
    }
  };
  
  // Get current tier
  static async getCurrentTier(): Promise<UserTier> {
    try {
      const stored = await AsyncStorage.getItem(this.TIER_KEY);
      if (stored === '2') {
        return this.TIER_2;
      }
      return this.TIER_1;
    } catch (error) {
      console.error('Error getting tier:', error);
      return this.TIER_1;
    }
  }
  
  // Upgrade to Level 2
  static async upgradeToLevel2(): Promise<boolean> {
    try {
      await AsyncStorage.setItem(this.TIER_KEY, '2');
      return true;
    } catch (error) {
      console.error('Error upgrading tier:', error);
      return false;
    }
  }
  
  // Check if user is Level 2
  static async isLevel2(): Promise<boolean> {
    const tier = await this.getCurrentTier();
    return tier.level === 2;
  }
  
  // Get tier limits
  static async getLimits() {
    const tier = await this.getCurrentTier();
    return tier.limits;
  }
  
  // Get tier benefits
  static async getBenefits() {
    const tier = await this.getCurrentTier();
    return tier.benefits;
  }
}

export default UserTierService;