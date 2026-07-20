//@ts-nocheck
import { Platform } from "react-native";

// Types for CBS customer data
export interface CBSCustomer {
    id: string;
    accountNumber: string;
    customerId: string;
    fullName: string;
    dateOfBirth: string;
    gender: "Male" | "Female" | "Other";
    phoneNumber: string;
    email?: string;
    address?: string;
    accountType: "Savings" | "Current" | "Business";
    accountStatus: "Active" | "Dormant" | "Closed";
    balance: number;
    currency: string;
    branchCode: string;
    lastTransactionDate: string;
    kycStatus: "Verified" | "Pending" | "Expired";
    missingFields: string[]; // Fields not available in CBS that user needs to provide
}

export interface CBSResponse {
    success: boolean;
    data?: CBSCustomer;
    message?: string;
    errorCode?: string;
}

export interface LinkAccountRequest {
    phoneNumber: string;
    accountOrIdNumber: string;
    customerDetails: CBSCustomer;
    userProvidedData: {
        name?: string;
        birthDate?: string;
        gender?: string;
        pin: string;
        useBiometrics: boolean;
        uploadedFiles?: any[];
    };
}

export interface LinkAccountResponse {
    success: boolean;
    linkedAccountId?: string;
    message?: string;
}

// Dummy customer database - simulating CBS data
const dummyCustomers: CBSCustomer[] = [
    {
        id: "1",
        accountNumber: "ACC00123456",
        customerId: "CUS7890123",
        fullName: "John K. Smith",
        dateOfBirth: "1985-06-15",
        gender: "Male",
        phoneNumber: "712345678",
        email: "john.smith@email.com",
        address: "123 Main Street, Nairobi",
        accountType: "Savings",
        accountStatus: "Active",
        balance: 24567.89,
        currency: "KES",
        branchCode: "NAI-001",
        lastTransactionDate: "2024-01-15",
        kycStatus: "Verified",
        missingFields: ["profilePhoto"] // Example: User needs to upload photo
    },
    {
        id: "2",
        accountNumber: "ACC00234567",
        customerId: "CUS8901234",
        fullName: "Mary W. Johnson",
        dateOfBirth: "1990-03-22",
        gender: "Female",
        phoneNumber: "723456789",
        email: "mary.j@email.com",
        address: "456 Park Avenue, Mombasa",
        accountType: "Current",
        accountStatus: "Active",
        balance: 125430.5,
        currency: "KES",
        branchCode: "MOM-001",
        lastTransactionDate: "2024-01-18",
        kycStatus: "Verified",
        missingFields: ["occupation", "nextOfKin"] // Missing fields in CBS
    },
    {
        id: "3",
        accountNumber: "ACC00345678",
        customerId: "CUS9012345",
        fullName: "Robert M. Kimani",
        dateOfBirth: "1978-11-30",
        gender: "Male",
        phoneNumber: "734567890",
        email: "r.kimani@email.com",
        address: "789 Business Plaza, Kisumu",
        accountType: "Business",
        accountStatus: "Active",
        balance: 567890.25,
        currency: "KES",
        branchCode: "KIS-001",
        lastTransactionDate: "2024-01-20",
        kycStatus: "Pending",
        missingFields: ["businessRegistration", "taxPin"] // Business customer specific
    },
    {
        id: "4",
        accountNumber: "ACC00456789",
        customerId: "CUS0123456",
        fullName: "Sarah A. Ochieng",
        dateOfBirth: "1995-08-12",
        gender: "Female",
        phoneNumber: "745678901",
        email: "sarah.o@email.com",
        address: "321 Lake View, Nakuru",
        accountType: "Savings",
        accountStatus: "Dormant",
        balance: 8900.75,
        currency: "KES",
        branchCode: "NAK-001",
        lastTransactionDate: "2023-06-10",
        kycStatus: "Expired",
        missingFields: ["idDocument", "proofOfAddress"] // KYC expired needs re-verification
    }
];

// Simulate API delay
const simulateNetworkDelay = () =>
    new Promise(
        (resolve) => setTimeout(resolve, Math.random() * 800 + 200) // 200-1000ms delay
    );

// Simulate API errors
const simulateRandomError = () => Math.random() < 0.1; // 10% chance of error

class CBSService {
    /**
     * Fetch customer details from CBS using account number or customer ID
     */
    static async fetchCustomerDetailsFromCBS(
        accountOrIdNumber: string,
        phoneNumber?: string
    ): Promise<CBSResponse> {
        try {
            await simulateNetworkDelay();

            // Simulate random API failure
            if (simulateRandomError()) {
                throw new Error("CBS_API_CONNECTION_FAILED");
            }

            // Remove any spaces and convert to uppercase for matching
            const searchTerm = accountOrIdNumber.trim().toUpperCase();

            // Search for customer by account number or customer ID
            const customer = dummyCustomers.find(
                (customer) =>
                    customer.accountNumber.toUpperCase() === searchTerm ||
                    customer.customerId.toUpperCase() === searchTerm ||
                    (phoneNumber &&
                        customer.phoneNumber === phoneNumber &&
                        (customer.accountNumber
                            .toUpperCase()
                            .includes(searchTerm) ||
                            customer.customerId
                                .toUpperCase()
                                .includes(searchTerm)))
            );

            if (!customer) {
                return {
                    success: false,
                    message:
                        "No customer found with the provided details. Please check and try again.",
                    errorCode: "CUSTOMER_NOT_FOUND"
                };
            }

            // Check if account is active
            if (customer.accountStatus !== "Active") {
                return {
                    success: false,
                    message: `Account is ${customer.accountStatus.toLowerCase()}. Please contact your branch.`,
                    errorCode: "ACCOUNT_INACTIVE",
                    data: customer
                };
            }

            // Check KYC status
            if (customer.kycStatus !== "Verified") {
                return {
                    success: true,
                    data: customer,
                    message: `Account found but KYC is ${customer.kycStatus.toLowerCase()}. Additional verification required.`
                };
            }

            return {
                success: true,
                data: customer
            };
        } catch (error) {
            console.error("CBS API Error:", error);

            // Handle different error types
            if (error.message === "CBS_API_CONNECTION_FAILED") {
                return {
                    success: false,
                    message:
                        "Unable to connect to CBS. Please try again later.",
                    errorCode: "CBS_UNAVAILABLE"
                };
            }

            return {
                success: false,
                message: "An unexpected error occurred. Please try again.",
                errorCode: "UNKNOWN_ERROR"
            };
        }
    }

    /**
     * Search for customer by phone number (for OTP verification step)
     */
    static async searchCustomerByPhone(
        phoneNumber: string
    ): Promise<CBSResponse> {
        try {
            await simulateNetworkDelay();

            const customer = dummyCustomers.find(
                (customer) => customer.phoneNumber === phoneNumber
            );

            if (!customer) {
                return {
                    success: false,
                    message: "No account found with this phone number.",
                    errorCode: "PHONE_NOT_REGISTERED"
                };
            }

            // Return minimal data for OTP verification
            const { fullName, accountNumber } = customer;
            return {
                success: true,
                data: {
                    ...customer,
                    // Mask account number for display: ACC00123456 -> ACC***3456
                    accountNumber:
                        accountNumber.slice(0, 3) +
                        "***" +
                        accountNumber.slice(-4)
                } as CBSCustomer
            };
        } catch (error) {
            console.error("Phone search error:", error);
            return {
                success: false,
                message: "Search service unavailable.",
                errorCode: "SEARCH_FAILED"
            };
        }
    }

    /**
     * Link customer account with mobile banking
     */
    static async linkCustomerAccount(
        request: LinkAccountRequest
    ): Promise<LinkAccountResponse> {
        try {
            await simulateNetworkDelay();

            // Simulate random failure during linking
            if (simulateRandomError()) {
                throw new Error("LINKING_FAILED");
            }

            // Validate required data
            if (
                !request.phoneNumber ||
                !request.accountOrIdNumber ||
                !request.userProvidedData.pin
            ) {
                return {
                    success: false,
                    message: "Missing required information"
                };
            }

            // Simulate successful linking
            const linkedAccountId = `MOB-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

            // Log the linking for debugging
            console.log("Account linking successful:", {
                accountId: request.accountOrIdNumber,
                linkedAccountId,
                timestamp: new Date().toISOString(),
                device: Platform.OS
            });

            return {
                success: true,
                linkedAccountId,
                message: "Account successfully linked to mobile banking"
            };
        } catch (error) {
            console.error("Account linking error:", error);

            if (error.message === "LINKING_FAILED") {
                return {
                    success: false,
                    message:
                        "Failed to link account. Please try again or contact support."
                };
            }

            return {
                success: false,
                message: "An error occurred during account linking."
            };
        }
    }

    /**
     * Validate OTP (simulated)
     */
    static async validateOTP(
        phoneNumber: string,
        otp: string
    ): Promise<boolean> {
        await simulateNetworkDelay();

        // For demo purposes, accept any 4-digit OTP
        // In real implementation, this would validate against your OTP service
        return otp.length === 4 && /^\d+$/.test(otp);
    }

    /**
     * Send OTP to phone number (simulated)
     */
    static async sendOTP(
        phoneNumber: string
    ): Promise<{ success: boolean; message: string }> {
        await simulateNetworkDelay();

        // Simulate OTP service
        const otpCode = Math.floor(1000 + Math.random() * 9000).toString();

        // In real app, this would call your SMS gateway
        console.log(`[DEMO] OTP ${otpCode} sent to ${phoneNumber}`);

        return {
            success: true,
            message: `OTP sent to ${phoneNumber}. For demo, use any 4-digit number.`
        };
    }

    /**
     * Get recent transactions for a customer (dummy data)
     */
    static async getRecentTransactions(
        accountNumber: string,
        limit: number = 5
    ) {
        await simulateNetworkDelay();

        const transactions = [
            {
                id: "1",
                date: "2024-01-20",
                description: "Mobile Money Deposit",
                amount: 5000,
                type: "credit"
            },
            {
                id: "2",
                date: "2024-01-19",
                description: "ATM Withdrawal",
                amount: -2000,
                type: "debit"
            },
            {
                id: "3",
                date: "2024-01-18",
                description: "Salary Deposit",
                amount: 45000,
                type: "credit"
            },
            {
                id: "4",
                date: "2024-01-17",
                description: "Utility Payment",
                amount: -3500,
                type: "debit"
            },
            {
                id: "5",
                date: "2024-01-16",
                description: "Bank Transfer",
                amount: -10000,
                type: "debit"
            }
        ];

        return {
            success: true,
            data: transactions.slice(0, limit),
            accountNumber,
            balance: 24567.89 // Mock balance
        };
    }

    /**
     * Get customer support information
     */
    static getSupportInfo() {
        return {
            phone: "0700 123 456",
            email: "support@bank.co.ke",
            workingHours: "Mon-Fri 8:00 AM - 5:00 PM",
            branches: dummyCustomers.map((c) => ({
                code: c.branchCode,
                location: c.address?.split(",")[1]?.trim() || "Nairobi"
            }))
        };
    }
}

export default CBSService;
