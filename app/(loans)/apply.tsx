import HeaderComponent from '@/components/HeaderComponent';
import { useGlobalContext } from '@/context/GlobalProvider';
import { formatDateForAPI } from '@/Utils/dateFormat';
import { generateXref } from '@/Utils/generateXref';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Calendar, CheckCircle2, ChevronDown, DollarSign, Info, Search, X } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Modal, Platform, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
//@ts-ignore
import Animated, { FadeInDown, SlideInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import { applyLoan, getLoanProducts } from '../api/loans';
import { getBranches } from '../api/savings';

interface LoanProduct {
  id: number;
  name: string;
  product_code: string;
  interest_rate: number;
  min_loan_amount: number;
  max_loan_amount: number;
  repayment_frequency: string;
  loan_term: number;
}

interface Branch {
  id: number;
  name: string;
  code: string;
}

const REPAYMENT_FREQUENCIES = [
  { id: 'daily', name: 'Daily' },
  { id: 'weekly', name: 'Weekly' },
  { id: 'biweekly', name: 'Bi-weekly' },
  { id: 'monthly', name: 'Monthly' },
  { id: 'quarterly', name: 'Quarterly' },
];

export default function ApplyLoanScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams();
  const { user, location, clientId, deviceId } = useGlobalContext();

  console.log("params:", params)

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [loanProducts, setLoanProducts] = useState<LoanProduct[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);

  const [selectedProduct, setSelectedProduct] = useState<LoanProduct | null>(null);
  const [selectedBranch, setSelectedBranch] = useState<Branch | null>(null);
  const [principalAmount, setPrincipalAmount] = useState('');
  const [loanPurpose, setLoanPurpose] = useState('');
  const [installments, setInstallments] = useState('');
  const [repaymentFrequency, setRepaymentFrequency] = useState('monthly');
  const [memo, setMemo] = useState('');

  const [showProductModal, setShowProductModal] = useState(false);
  const [showBranchModal, setShowBranchModal] = useState(false);
  const [showFrequencyModal, setShowFrequencyModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    setLoading(true);
    await Promise.all([fetchLoanProducts(), fetchBranches()]);

    // If coming from a product list with a selected product
    if (params.productId) {
      const prod = loanProducts.find(p => p.id.toString() === params.productId);
      if (prod) setSelectedProduct(prod);
    }
    setLoading(false);
  };

  // Re-check for selected product when products are loaded
  useEffect(() => {
    if (loanProducts.length > 0 && params.productId) {
      const prod = loanProducts.find(p => p.id.toString() === params.productId);
      if (prod) {
        setSelectedProduct(prod);
        setPrincipalAmount(
    params.minLoanAmount?.toString() ||
    prod.min_loan_amount?.toString() ||
    ""
  );
        setInstallments(prod.loan_term.toString());
      }
    }
    
  }, [loanProducts, params.productId]);

  console.log("principalAmount:",principalAmount)

  const fetchLoanProducts = async () => {
    try {
      const data = {
        txntimestamp: new Date().toISOString(),
        xref: generateXref(),
        transactionDetails: {
          direction: "0200",
          transactionType: "LOANPRODUCTS",
          transactionCode: "LOANPRODUCTS",
          hostCode: "MOBILE",
          limit: 50,
          offset: 0,
          fields: ["id", "name", "product_code", "min_loan_amount", "max_loan_amount", "repayment_frequency", "loan_term"]
        },
        channelDetails: {
          host: "IP",
          geolocation: `${location.latitude || '-1.2921'},${location.longitude || '36.8219'}`,
          userAgent: Platform.OS,
          userAgentVersion: '1.0',
          channel: "MOBILE",
          clientId: clientId,
          deviceId: deviceId
        }
      };
      const response = await getLoanProducts(data);
      if (response?.data?.products) {
        setLoanProducts(response.data.products);
      }
    } catch (error) {
      console.error('Error fetching loan products:', error);
    }
  };

  const fetchBranches = async () => {
    try {
      const data = {
        txntimestamp: new Date().toISOString(),
        xref: generateXref(),
        transactionDetails: {
          direction: "0200",
          transactionType: "LOANBRANCHES",
          transactionCode: "LOANBRANCHES",
          hostCode: "MOBILE",
          limit: 50,
          offset: 0,
          fields: ["name", "code", "active"],
          activeOnly: true
        },
        channelDetails: {
          host: "IP",
          geolocation: `${location.latitude || '-1.2921'},${location.longitude || '36.8219'}`,
          userAgent: Platform.OS,
          userAgentVersion: '1.0',
          channel: "MOBILE",
          clientId: clientId,
          deviceId: deviceId
        }
      };
      const response = await getBranches(data);
      if (response?.data?.branches) {
        setBranches(response.data.branches);
      }
    } catch (error) {
      console.error('Error fetching branches:', error);
    }
  };

  const handleApply = async () => {
    if (!selectedProduct || !principalAmount || !loanPurpose || !installments || !selectedBranch) {
      Toast.show({
        type: 'error',
        text1: t('common_phrases.required_fields'),
        text2: 'Please fill in all required fields'
      });
      return;
    }

    const amount = parseFloat(principalAmount);
    if (amount < selectedProduct.min_loan_amount || amount > selectedProduct.max_loan_amount) {
      Toast.show({
        type: 'error',
        text1: 'Invalid Amount',
        text2: `Amount must be between ${selectedProduct.min_loan_amount} and ${selectedProduct.max_loan_amount}`
      });
      return;
    }

    setSubmitting(true);
    try {
      const now = new Date();
      const firstPayment = new Date();
      firstPayment.setMonth(now.getMonth() + 1);

      const data = {
        txntimestamp: now.toISOString(),
        xref: generateXref(),
        transactionDetails: {
          direction: "0200",
          transactionType: "LOANAPPLICATION",
          transactionCode: "LOANAPPLICATION",
          hostCode: "MOBILE",
          partnerId: parseInt(user?.userId || "0"),
          phoneNumber: user?.phoneNumber || "",
          loanProductId: selectedProduct.id,
          principalAmount: amount,
          loanPurpose: loanPurpose,
          installments: parseInt(installments),
          repaymentFrequency: repaymentFrequency,
          contractDate: formatDateForAPI(now),
          firstPaymentDate: formatDateForAPI(firstPayment),
          applyDownPayment: false,
          branchId: selectedBranch.id,
          memo: memo || `Application for ${selectedProduct.name}`
        },
        channelDetails: {
          host: "IP",
          geolocation: `${location.latitude || '-1.2921'},${location.longitude || '36.8219'}`,
          userAgent: Platform.OS,
          userAgentVersion: '1.0',
          channel: "MOBILE",
          clientId: clientId,
          deviceId: deviceId
        }
      };

      const response = await applyLoan(data);

      if (response?.data?.response_code === "00" || response?.data?.response === "Success") {
        Toast.show({
          type: 'success',
          text1: 'Successful',
          text2: 'Loan application submitted successfully'
        });
        router.replace('/(loans)');
      } else {
        throw new Error(response?.data?.error_data || response?.data?.message || 'Failed to submit application');
      }
    } catch (error: any) {
      console.error('Error applying for loan:', error);
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.message || 'Failed to submit application'
      });
    } finally {
      setSubmitting(false);
    }
  };

  const SelectionModal = ({ visible, onClose, data, onSelect, title, placeholder, type }: any) => (
    <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
      <View className="flex-1 bg-black/50 justify-end">
        <Animated.View entering={SlideInDown} className="bg-white rounded-t-3xl h-[80%] px-6 pt-6">
          <View className="flex-row justify-between items-center mb-6">
            <Text className="text-2xl font-bold text-headings">{title}</Text>
            <TouchableOpacity onPress={onClose} className="p-2 bg-gray-100 rounded-full">
              <X size={20} color="#666" />
            </TouchableOpacity>
          </View>
          <View className="flex-row items-center bg-gray-100 rounded-xl px-4 py-3 mb-6">
            <Search size={20} color="#999" />
            <TextInput
              placeholder={placeholder}
              className="flex-1 ml-2 text-base"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
          <ScrollView showsVerticalScrollIndicator={false}>
            {data.filter((item: any) => item.name.toLowerCase().includes(searchQuery.toLowerCase())).map((item: any) => (
              <TouchableOpacity
                key={item.id}
                onPress={() => { onSelect(item); onClose(); setSearchQuery(''); }}
                className="border-b border-gray-100 py-4 flex-row justify-between items-center"
              >
                <View className="flex-1">
                  <Text className="text-lg font-semibold text-textPrimary">{item.name}</Text>
                  {type === 'product' && (
                    <Text className="text-sm text-gray-500">
                      {item.interest_rate}% profit • {item.repayment_frequency} • Max {item.loan_term} terms
                    </Text>
                  )}
                </View>
                {((type === 'product' && selectedProduct?.id === item.id) ||
                  (type === 'branch' && selectedBranch?.id === item.id) ||
                  (type === 'frequency' && repaymentFrequency === item.id)) && (
                    <CheckCircle2 size={24} color="#008B5C" />
                  )}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <StatusBar style='dark' />
      <HeaderComponent screenTitle="Apply for Loan" onPress={() => router.back()} color='black' />

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#008B5C" />
        </View>
      ) : (
        <View className="flex-1">
          <ScrollView className="flex-1 px-6 pt-4" showsVerticalScrollIndicator={false}>
            <Animated.View entering={FadeInDown.duration(500)}>
              <Text className="text-headings text-3xl font-bold mb-2">Loan Application</Text>
              <Text className="text-textSecondary text-lg mb-8">Complete the form below to apply for a new loan.</Text>

              {/* Loan Product Selector */}
              <View className="mb-6">
                <Text className="text-headings font-bold text-lg mb-3">Loan Product</Text>
                <TouchableOpacity
                  onPress={() => setShowProductModal(true)}
                  className="bg-white border border-gray-200 rounded-2xl px-5 py-5 flex-row items-center justify-between shadow-sm"
                >
                  <View>
                    <Text className={`text-lg ${selectedProduct ? 'text-textPrimary font-semibold' : 'text-gray-400'}`}>
                      {selectedProduct ? selectedProduct.name : "Select Loan Product"}
                    </Text>
                    {selectedProduct && (
                      <Text className="text-sm text-greenPrimary mt-1">
                        Profit Rate: {params.profitRate}%
                      </Text>
                    )}
                  </View>
                  <ChevronDown size={24} color="#999" />
                </TouchableOpacity>
              </View>

              {/* Amount Input */}
              <View className="mb-6">
                <Text className="text-headings font-bold text-lg mb-3">Principal Amount</Text>
                <View className="bg-white border border-gray-200 rounded-2xl px-5 py-4 flex-row items-center shadow-sm">
                  <DollarSign size={20} color="#008B5C" />
                  <TextInput
                    placeholder="0.00"
                    keyboardType="numeric"
                    className="flex-1 ml-3 text-lg font-semibold text-textPrimary"
                    value={principalAmount}
                    onChangeText={setPrincipalAmount}
                  />
                </View>
                {selectedProduct && (
                  <Text className="text-xs text-gray-500 mt-2 ml-1">
                    Min: ${selectedProduct.min_loan_amount} • Max: ${selectedProduct.max_loan_amount}
                  </Text>
                )}
              </View>

              {/* Loan Purpose */}
              <View className="mb-6">
                <Text className="text-headings font-bold text-lg mb-3">Loan Purpose</Text>
                <View className="bg-white border border-gray-200 rounded-2xl px-5 py-4 flex-row items-center shadow-sm">
                  <Info size={20} color="#008B5C" />
                  <TextInput
                    placeholder="e.g. Business Expansion"
                    className="flex-1 ml-3 text-lg text-textPrimary"
                    value={loanPurpose}
                    onChangeText={setLoanPurpose}
                  />
                </View>
              </View>

              {/* Installments & Frequency Row */}
              <View className="flex-row mb-6">
                <View className="flex-1 mr-2">
                  <Text className="text-headings font-bold text-lg mb-3">Installments</Text>
                  <View className="bg-white border border-gray-200 rounded-2xl px-5 py-4 flex-row items-center shadow-sm">
                    <Calendar size={20} color="#008B5C" />
                    <TextInput
                      placeholder="12"
                      keyboardType="numeric"
                      className="flex-1 ml-3 text-lg text-textPrimary"
                      value={installments}
                      onChangeText={setInstallments}
                    />
                  </View>
                </View>
                <View className="flex-1 ml-2">
                  <Text className="text-headings font-bold text-lg mb-3">Frequency</Text>
                  <TouchableOpacity
                    onPress={() => setShowFrequencyModal(true)}
                    className="bg-white border border-gray-200 rounded-2xl px-5 py-[18px] flex-row items-center justify-between shadow-sm"
                  >
                    <Text className="text-lg text-textPrimary capitalize">
                      {repaymentFrequency}
                    </Text>
                    <ChevronDown size={20} color="#999" />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Branch Selector */}
              <View className="mb-6">
                <Text className="text-headings font-bold text-lg mb-3">Home Branch</Text>
                <TouchableOpacity
                  onPress={() => setShowBranchModal(true)}
                  className="bg-white border border-gray-200 rounded-2xl px-5 py-5 flex-row items-center justify-between shadow-sm"
                >
                  <Text className={`text-lg ${selectedBranch ? 'text-textPrimary font-semibold' : 'text-gray-400'}`}>
                    {selectedBranch ? selectedBranch.name : "Select Your Branch"}
                  </Text>
                  <ChevronDown size={24} color="#999" />
                </TouchableOpacity>
              </View>

              {/* Additional Info / Memo */}
              <View className="mb-8">
                <Text className="text-headings font-bold text-lg mb-3">Additional Memo</Text>
                <View className="bg-white border border-gray-200 rounded-2xl px-5 py-4 shadow-sm">
                  <TextInput
                    placeholder="Add any additional notes here..."
                    multiline
                    numberOfLines={3}
                    className="text-lg text-textPrimary min-h-[80px]"
                    value={memo}
                    onChangeText={setMemo}
                    textAlignVertical="top"
                  />
                </View>
              </View>
            </Animated.View>
            <View className="h-10" />
          </ScrollView>

          <View className="px-6 pb-8 pt-4 bg-white border-t border-gray-100">
            <TouchableOpacity
              onPress={handleApply}
              disabled={submitting}
              className={`rounded-2xl py-5 items-center justify-center flex-row ${submitting ? 'bg-gray-300' : 'bg-greenPrimary'}`}
              style={{ elevation: 4, shadowColor: '#008B5C', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 12 }}
            >
              {submitting ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text className="text-white text-xl font-bold">Submit Application</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Modals */}
      <SelectionModal
        visible={showProductModal}
        onClose={() => setShowProductModal(false)}
        data={loanProducts}
        onSelect={(p: LoanProduct) => {
          setSelectedProduct(p);
          setPrincipalAmount(p.min_loan_amount.toString());
          setInstallments(p.loan_term.toString());
          setRepaymentFrequency(p.repayment_frequency.toLowerCase());
        }}
        title="Select Loan Product"
        placeholder="Search Products..."
        type="product"
      />

      <SelectionModal
        visible={showBranchModal}
        onClose={() => setShowBranchModal(false)}
        data={branches}
        onSelect={setSelectedBranch}
        title="Select Home Branch"
        placeholder="Search Branches..."
        type="branch"
      />

      <SelectionModal
        visible={showFrequencyModal}
        onClose={() => setShowFrequencyModal(false)}
        data={REPAYMENT_FREQUENCIES}
        onSelect={(f: any) => setRepaymentFrequency(f.id)}
        title="Repayment Frequency"
        placeholder="Search..."
        type="frequency"
      />
    </SafeAreaView>
  );
}