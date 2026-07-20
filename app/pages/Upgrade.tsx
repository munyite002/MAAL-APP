import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  ScrollView, 
  Alert, 
  Image,
  Platform 
} from 'react-native';
import { router } from 'expo-router';
import BgPrimaryScreen from '@/components/BgPrimaryScreen';
import { StatusBar } from 'expo-status-bar';
import { images } from "@/constants";
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useTranslation } from 'react-i18next';

enum UpgradeStep {
  PERSONAL_INFO = 1,
  ID_DOCUMENTS = 2,
  FACE_RECOGNITION = 3,
  SUCCESS = 4
}

export default function Upgrade() {
  const { t } = useTranslation();
  const [currentStep, setCurrentStep] = useState<UpgradeStep>(UpgradeStep.PERSONAL_INFO);
  const [submitting, setSubmitting] = useState(false);
  
  // Personal Info State
  const [formData, setFormData] = useState({
    fullName: '',
    gender: '',
    dateOfBirth: '',
    address: {
      county: '',
      district: '',
      subCounty: '',
      village: ''
    },
    nextOfKin: [
      { name: '', phone: '', relationship: '' },
      { name: '', phone: '', relationship: '' }
    ]
  });
  
  // Document Upload State
  const [selectedDocuments, setSelectedDocuments] = useState({
    idFront: null as any,
    idBack: null as any,
    passport: null as any,
    foreignId: null as any,
  });
  
  // Face Recognition State
  const [facePhoto, setFacePhoto] = useState<string | null>(null);
  const [isFaceVerified, setIsFaceVerified] = useState(false);
  const [facing, setFacing] = useState<'front' | 'back'>('front');
  const [permission, requestPermission] = useCameraPermissions();
  
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [activeDocumentType, setActiveDocumentType] = useState<string>('national-id');

  // Handle Next Step
  const handleNextStep = async () => {
    setSubmitting(true);
    try {
      switch (currentStep) {
        case UpgradeStep.PERSONAL_INFO:
          // Validate personal info
          if (!formData.fullName.trim()) {
            setErrors({ fullName: 'Full name is required' });
            return;
          }
          if (!formData.gender) {
            setErrors({ gender: 'Gender is required' });
            return;
          }
          if (!formData.dateOfBirth) {
            setErrors({ dateOfBirth: 'Date of birth is required' });
            return;
          }
          if (!formData.address.county || !formData.address.district) {
            setErrors({ address: 'County and district are required' });
            return;
          }
          
          // Validate at least 2 next of kin
          const validNextOfKin = formData.nextOfKin.filter(kin => 
            kin.name.trim() && kin.phone.trim()
          );
          if (validNextOfKin.length < 2) {
            Alert.alert('Next of Kin Required', 'Please provide at least 2 next of kin with name and phone number');
            return;
          }
          
          setCurrentStep(UpgradeStep.ID_DOCUMENTS);
          break;
          
        case UpgradeStep.ID_DOCUMENTS:
          // Validate at least one ID document is uploaded
          const hasNationalId = selectedDocuments.idFront && selectedDocuments.idBack;
          const hasPassport = selectedDocuments.passport;
          const hasForeignId = selectedDocuments.foreignId;
          
          if (!hasNationalId && !hasPassport && !hasForeignId) {
            Alert.alert('ID Required', 'Please upload at least one valid identification document');
            return;
          }
          
          setCurrentStep(UpgradeStep.FACE_RECOGNITION);
          break;
          
        case UpgradeStep.FACE_RECOGNITION:
          if (!isFaceVerified) {
            Alert.alert('Face Verification Required', 'Please complete face recognition to proceed');
            return;
          }
          
          // Submit all data to backend
          await submitUpgradeRequest();
          setCurrentStep(UpgradeStep.SUCCESS);
          break;
          
        case UpgradeStep.SUCCESS:
          router.replace('/(tabs)');
          break;
      }
      setErrors({});
    } catch (error) {
      console.error('Upgrade error:', error);
      Alert.alert('Error', 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // Submit upgrade request
  const submitUpgradeRequest = async () => {
    // TODO: Implement API call
    console.log('Submitting upgrade:', {
      personalInfo: formData,
      documents: selectedDocuments,
      faceVerified: isFaceVerified
    });
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // Save upgrade status locally
    // await AsyncStorage.setItem('@user_tier', 'level-2');
  };

  // Handle Back
  const handleBack = () => {
    if (currentStep > UpgradeStep.PERSONAL_INFO) {
      setCurrentStep(currentStep - 1);
    } else {
      router.back();
    }
  };

  // Add Next of Kin
  const addNextOfKin = () => {
    if (formData.nextOfKin.length >= 3) {
      Alert.alert('Maximum Reached', 'Maximum of 3 next of kin allowed');
      return;
    }
    
    setFormData({
      ...formData,
      nextOfKin: [...formData.nextOfKin, { name: '', phone: '', relationship: '' }]
    });
  };

  // Remove Next of Kin
  const removeNextOfKin = (index: number) => {
    if (formData.nextOfKin.length <= 2) {
      Alert.alert('Minimum Required', 'At least 2 next of kin are required');
      return;
    }
    
    const updated = [...formData.nextOfKin];
    updated.splice(index, 1);
    setFormData({ ...formData, nextOfKin: updated });
  };

  // Update Next of Kin
  const updateNextOfKin = (index: number, field: string, value: string) => {
    const updated = [...formData.nextOfKin];
    updated[index] = { ...updated[index], [field]: value };
    setFormData({ ...formData, nextOfKin: updated });
  };

  // Pick Document Image
  const pickDocumentImage = async (documentType: string, side?: 'front' | 'back') => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [3, 2],
        quality: 0.8,
      });

      if (!result.canceled) {
        const key = side ? `${documentType}${side.charAt(0).toUpperCase() + side.slice(1)}` : documentType;
        setSelectedDocuments(prev => ({
          ...prev,
          [key]: result.assets[0]
        }));
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  // Take Photo with Camera
  const takeFacePhoto = async () => {
    if (!permission?.granted) {
      const permissionResult = await requestPermission();
      if (!permissionResult.granted) {
        Alert.alert('Permission Required', 'Camera permission is required for face verification');
        return;
      }
    }

    try {
      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      });

      if (!result.canceled) {
        setFacePhoto(result.assets[0].uri);
        // TODO: Send to face verification API
        // For demo, simulate verification after 2 seconds
        setTimeout(() => {
          setIsFaceVerified(true);
          Alert.alert('Success', 'Face verification successful!');
        }, 2000);
      }
    } catch (error) {
      console.error('Camera error:', error);
      Alert.alert('Error', 'Failed to take photo');
    }
  };

  // Render Step Indicator
  const renderStepIndicator = () => (
    <View className="flex-row justify-center items-center py-4">
      {[1, 2, 3, 4].map((step) => (
        <React.Fragment key={step}>
          <View className={`w-8 h-8 rounded-full ${step <= currentStep ? 'bg-greenPrimary' : 'bg-gray-300'} items-center justify-center`}>
            <Text className={`font-bold ${step <= currentStep ? 'text-white' : 'text-gray-500'}`}>
              {step}
            </Text>
          </View>
          {step < 4 && (
            <View className={`h-1 w-8 ${step < currentStep ? 'bg-greenPrimary' : 'bg-gray-300'}`} />
          )}
        </React.Fragment>
      ))}
    </View>
  );

  // Step 1: Personal Information
  const renderPersonalInfoStep = () => (
    <ScrollView className="px-4" showsVerticalScrollIndicator={false}>
      <View className="py-4">
        <Text className="text-primary font-bold text-4xl">
          Upgrade to Level 2
        </Text>
        <Text className="text-headings font-normal text-xl">
          Complete your profile information
        </Text>
      </View>

      <View className="space-y-4">
        {/* Basic Information */}
        <View>
          <Text className="text-lg font-medium mb-2">Full Name</Text>
          <TextInput
            placeholder="Enter your full legal name"
            value={formData.fullName}
            onChangeText={(text) => {
              setFormData({ ...formData, fullName: text });
              if (errors.fullName) setErrors({ ...errors, fullName: '' });
            }}
            className={`border ${errors.fullName ? 'border-red-500' : 'border-hairline border-textSecondary'} rounded-lg px-3 py-4 text-textPrimary`}
          />
          {errors.fullName && (
            <Text className="text-red-500 text-sm mt-1">{errors.fullName}</Text>
          )}
        </View>

        <View>
          <Text className="text-lg font-medium mb-2">Gender</Text>
          <View className="flex-row space-x-4">
            {['Male', 'Female', 'Other'].map((gender) => (
              <TouchableOpacity
                key={gender}
                onPress={() => {
                  setFormData({ ...formData, gender });
                  if (errors.gender) setErrors({ ...errors, gender: '' });
                }}
                className={`px-4 py-2 rounded-lg ${formData.gender === gender ? 'bg-greenPrimary' : 'bg-gray-100'}`}
              >
                <Text className={formData.gender === gender ? 'text-white' : 'text-textPrimary'}>
                  {gender}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          {errors.gender && (
            <Text className="text-red-500 text-sm mt-1">{errors.gender}</Text>
          )}
        </View>

        <View>
          <Text className="text-lg font-medium mb-2">Date of Birth</Text>
          <TextInput
            placeholder="YYYY-MM-DD"
            value={formData.dateOfBirth}
            onChangeText={(text) => {
              setFormData({ ...formData, dateOfBirth: text });
              if (errors.dateOfBirth) setErrors({ ...errors, dateOfBirth: '' });
            }}
            className={`border ${errors.dateOfBirth ? 'border-red-500' : 'border-hairline border-textSecondary'} rounded-lg px-3 py-4 text-textPrimary`}
          />
          {errors.dateOfBirth && (
            <Text className="text-red-500 text-sm mt-1">{errors.dateOfBirth}</Text>
          )}
        </View>

        {/* Address */}
        <View className="mt-6">
          <Text className="text-xl font-bold mb-4">Address Details</Text>
          
          <View className="space-y-3">
            <View>
              <Text className="text-lg font-medium mb-1">County</Text>
              <TextInput
                placeholder="Enter your county"
                value={formData.address.county}
                onChangeText={(text) => setFormData({
                  ...formData,
                  address: { ...formData.address, county: text }
                })}
                className="border border-hairline border-textSecondary rounded-lg px-3 py-3 text-textPrimary"
              />
            </View>

            <View>
              <Text className="text-lg font-medium mb-1">District</Text>
              <TextInput
                placeholder="Enter your district"
                value={formData.address.district}
                onChangeText={(text) => setFormData({
                  ...formData,
                  address: { ...formData.address, district: text }
                })}
                className="border border-hairline border-textSecondary rounded-lg px-3 py-3 text-textPrimary"
              />
            </View>

            <View>
              <Text className="text-lg font-medium mb-1">Sub-County (Optional)</Text>
              <TextInput
                placeholder="Enter your sub-county"
                value={formData.address.subCounty}
                onChangeText={(text) => setFormData({
                  ...formData,
                  address: { ...formData.address, subCounty: text }
                })}
                className="border border-hairline border-textSecondary rounded-lg px-3 py-3 text-textPrimary"
              />
            </View>

            <View>
              <Text className="text-lg font-medium mb-1">Village/Street (Optional)</Text>
              <TextInput
                placeholder="Enter your village or street"
                value={formData.address.village}
                onChangeText={(text) => setFormData({
                  ...formData,
                  address: { ...formData.address, village: text }
                })}
                className="border border-hairline border-textSecondary rounded-lg px-3 py-3 text-textPrimary"
              />
            </View>
          </View>
        </View>

        {/* Next of Kin */}
        <View className="mt-6">
          <View className="flex-row justify-between items-center mb-4">
            <Text className="text-xl font-bold">Next of Kin</Text>
            <Text className="text-textSecondary">
              {formData.nextOfKin.length}/3 (Min: 2)
            </Text>
          </View>
          
          <Text className="text-textSecondary mb-4">
            Provide details of at least 2 next of kin
          </Text>

          {formData.nextOfKin.map((kin, index) => (
            <View key={index} className="mb-6 p-4 border border-gray-200 rounded-lg">
              <View className="flex-row justify-between items-center mb-3">
                <Text className="text-lg font-medium">Next of Kin #{index + 1}</Text>
                {formData.nextOfKin.length > 2 && (
                  <TouchableOpacity
                    onPress={() => removeNextOfKin(index)}
                    className="px-3 py-1 bg-red-100 rounded"
                  >
                    <Text className="text-red-600">Remove</Text>
                  </TouchableOpacity>
                )}
              </View>

              <View className="space-y-3">
                <TextInput
                  placeholder="Full Name"
                  value={kin.name}
                  onChangeText={(text) => updateNextOfKin(index, 'name', text)}
                  className="border border-gray-300 rounded-lg px-3 py-3 text-textPrimary"
                />

                <TextInput
                  placeholder="Phone Number"
                  value={kin.phone}
                  onChangeText={(text) => updateNextOfKin(index, 'phone', text)}
                  keyboardType="phone-pad"
                  className="border border-gray-300 rounded-lg px-3 py-3 text-textPrimary"
                />

                <TextInput
                  placeholder="Relationship (e.g., Spouse, Parent)"
                  value={kin.relationship}
                  onChangeText={(text) => updateNextOfKin(index, 'relationship', text)}
                  className="border border-gray-300 rounded-lg px-3 py-3 text-textPrimary"
                />
              </View>
            </View>
          ))}

          {formData.nextOfKin.length < 3 && (
            <TouchableOpacity
              onPress={addNextOfKin}
              className="flex-row items-center justify-center py-3 border-2 border-dashed border-greenPrimary rounded-lg"
            >
              <Text className="text-greenPrimary font-bold text-lg mr-2">+</Text>
              <Text className="text-greenPrimary font-medium">Add Another Next of Kin</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </ScrollView>
  );

  // Step 2: ID Documents
  const renderIDDocumentsStep = () => (
    <ScrollView className="px-4" showsVerticalScrollIndicator={false}>
      <View className="py-4">
        <Text className="text-primary font-bold text-4xl">
          ID Verification
        </Text>
        <Text className="text-headings font-normal text-xl">
          Upload identification documents
        </Text>
      </View>

      <View className="space-y-6">
        {/* Document Type Selection */}
        <View className="flex-row border-b border-gray-200">
          {['national-id', 'passport', 'foreign-id'].map((type) => (
            <TouchableOpacity
              key={type}
              onPress={() => setActiveDocumentType(type)}
              className={`flex-1 py-3 border-b-2 ${activeDocumentType === type ? 'border-greenPrimary' : 'border-transparent'}`}
            >
              <Text className={`text-center font-medium ${activeDocumentType === type ? 'text-greenPrimary' : 'text-gray-500'}`}>
                {type === 'national-id' ? 'National ID' : 
                 type === 'passport' ? 'Passport' : 'Foreign ID'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* National ID Upload */}
        {activeDocumentType === 'national-id' && (
          <View>
            <Text className="text-lg font-medium mb-4">
              Upload National ID (Front & Back)
            </Text>
            <Text className="text-textSecondary mb-6">
              Ensure the ID is valid, clear, and all details are readable
            </Text>

            <View className="flex-row justify-between space-x-4">
              {/* Front Side */}
              <TouchableOpacity
                onPress={() => pickDocumentImage('id', 'front')}
                className="flex-1 border-2 border-dashed border-gray-300 rounded-xl p-6 items-center"
              >
                {selectedDocuments.idFront ? (
                  <>
                    <Image
                      source={{ uri: selectedDocuments.idFront.uri }}
                      className="w-24 h-24 rounded-lg mb-2"
                      resizeMode="cover"
                    />
                    <Text className="text-greenPrimary text-sm">Front Uploaded ✓</Text>
                  </>
                ) : (
                  <>
                    <Text className="text-3xl text-gray-400 mb-2">📷</Text>
                    <Text className="text-center text-gray-600">Front Side</Text>
                    <Text className="text-sm text-gray-400 mt-1">Tap to upload</Text>
                  </>
                )}
              </TouchableOpacity>

              {/* Back Side */}
              <TouchableOpacity
                onPress={() => pickDocumentImage('id', 'back')}
                className="flex-1 border-2 border-dashed border-gray-300 rounded-xl p-6 items-center"
              >
                {selectedDocuments.idBack ? (
                  <>
                    <Image
                      source={{ uri: selectedDocuments.idBack.uri }}
                      className="w-24 h-24 rounded-lg mb-2"
                      resizeMode="cover"
                    />
                    <Text className="text-greenPrimary text-sm">Back Uploaded ✓</Text>
                  </>
                ) : (
                  <>
                    <Text className="text-3xl text-gray-400 mb-2">📷</Text>
                    <Text className="text-center text-gray-600">Back Side</Text>
                    <Text className="text-sm text-gray-400 mt-1">Tap to upload</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Passport Upload */}
        {activeDocumentType === 'passport' && (
          <View>
            <Text className="text-lg font-medium mb-4">
              Upload Passport
            </Text>
            <Text className="text-textSecondary mb-6">
              Upload the photo page of your valid passport
            </Text>

            <TouchableOpacity
              onPress={() => pickDocumentImage('passport')}
              className="border-2 border-dashed border-gray-300 rounded-xl p-8 items-center"
            >
              {selectedDocuments.passport ? (
                <>
                  <Image
                    source={{ uri: selectedDocuments.passport.uri }}
                    className="w-48 h-32 rounded-lg mb-4"
                    resizeMode="cover"
                  />
                  <Text className="text-greenPrimary font-medium">Passport Uploaded ✓</Text>
                  <Text className="text-sm text-gray-500 mt-1">Tap to change</Text>
                </>
              ) : (
                <>
                  <Text className="text-4xl text-gray-400 mb-4">🛂</Text>
                  <Text className="text-center text-lg text-gray-600">Upload Passport</Text>
                  <Text className="text-sm text-gray-400 mt-2">
                    Photo page must be clear and valid
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        )}

        {/* Foreign ID Upload */}
        {activeDocumentType === 'foreign-id' && (
          <View>
            <Text className="text-lg font-medium mb-4">
              Upload Foreign ID
            </Text>
            <Text className="text-textSecondary mb-6">
              Upload your foreign identification document
            </Text>

            <TouchableOpacity
              onPress={() => pickDocumentImage('foreignId')}
              className="border-2 border-dashed border-gray-300 rounded-xl p-8 items-center"
            >
              {selectedDocuments.foreignId ? (
                <>
                  <Image
                    source={{ uri: selectedDocuments.foreignId.uri }}
                    className="w-48 h-32 rounded-lg mb-4"
                    resizeMode="cover"
                  />
                  <Text className="text-greenPrimary font-medium">Foreign ID Uploaded ✓</Text>
                  <Text className="text-sm text-gray-500 mt-1">Tap to change</Text>
                </>
              ) : (
                <>
                  <Text className="text-4xl text-gray-400 mb-4">🆔</Text>
                  <Text className="text-center text-lg text-gray-600">Upload Foreign ID</Text>
                  <Text className="text-sm text-gray-400 mt-2">
                    Ensure all details are clear and readable
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        )}

        {/* Requirements */}
        <View className="mt-8 p-4 bg-blue-50 rounded-lg">
          <Text className="font-bold text-blue-800 mb-2">Requirements:</Text>
          <Text className="text-blue-700 text-sm mb-1">• Documents must be valid and not expired</Text>
          <Text className="text-blue-700 text-sm mb-1">• All text must be clear and readable</Text>
          <Text className="text-blue-700 text-sm">• Uploaded images should be high quality</Text>
        </View>
      </View>
    </ScrollView>
  );

  // Step 3: Face Recognition
  const renderFaceRecognitionStep = () => (
    <ScrollView className="px-4" showsVerticalScrollIndicator={false}>
      <View className="py-4">
        <Text className="text-primary font-bold text-4xl">
          Face Verification
        </Text>
        <Text className="text-headings font-normal text-xl">
          Complete face recognition for security
        </Text>
      </View>

      <View className="items-center py-8">
        {/* Status Indicator */}
        <View className="mb-8">
          {isFaceVerified ? (
            <View className="items-center">
              <View className="w-32 h-32 bg-green-100 rounded-full items-center justify-center mb-4">
                <Text className="text-5xl">✅</Text>
              </View>
              <Text className="text-xl font-bold text-greenPrimary">Verified!</Text>
              <Text className="text-textSecondary mt-2">Face recognition completed successfully</Text>
            </View>
          ) : facePhoto ? (
            <View className="items-center">
              <Image
                source={{ uri: facePhoto }}
                className="w-64 h-64 rounded-xl mb-4"
                resizeMode="cover"
              />
              <Text className="text-textSecondary">Processing verification...</Text>
            </View>
          ) : (
            <View className="items-center">
              <View className="w-64 h-64 bg-gray-100 rounded-xl items-center justify-center mb-4">
                <Text className="text-5xl">📸</Text>
              </View>
              <Text className="text-lg font-medium">Take a clear photo of your face</Text>
              <Text className="text-textSecondary text-center mt-2">
                Ensure good lighting and face the camera directly
              </Text>
            </View>
          )}
        </View>

        {/* Instructions */}
        <View className="bg-yellow-50 p-4 rounded-lg mb-8 w-full">
          <Text className="font-bold text-yellow-800 mb-2">Instructions:</Text>
          <Text className="text-yellow-700 text-sm mb-1">• Face the camera directly in good lighting</Text>
          <Text className="text-yellow-700 text-sm mb-1">• Remove glasses, hats, or masks</Text>
          <Text className="text-yellow-700 text-sm">• Keep a neutral expression</Text>
        </View>

        {/* Action Buttons */}
        {!isFaceVerified && (
          <View className="w-full space-y-4">
            <TouchableOpacity
              onPress={takeFacePhoto}
              className="bg-greenPrimary rounded-lg py-4 px-6 items-center"
              disabled={submitting}
            >
              <Text className="text-white font-bold text-lg">
                {facePhoto ? 'Retake Photo' : 'Take Photo'}
              </Text>
            </TouchableOpacity>

            {facePhoto && !isFaceVerified && (
              <TouchableOpacity
                onPress={() => {
                  // Simulate verification
                  setIsFaceVerified(true);
                  Alert.alert('Success', 'Face verification successful!');
                }}
                className="bg-blue-500 rounded-lg py-4 px-6 items-center"
                disabled={submitting}
              >
                <Text className="text-white font-bold text-lg">
                  {submitting ? 'Verifying...' : 'Verify Face'}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Verification Note */}
        {isFaceVerified && (
          <View className="mt-8 p-4 bg-green-50 rounded-lg w-full">
            <Text className="font-bold text-green-800 mb-2">✓ Face Verified</Text>
            <Text className="text-green-700">
              Your face has been successfully verified against your ID documents
            </Text>
          </View>
        )}
      </View>
    </ScrollView>
  );

  // Step 4: Success
  const renderSuccessStep = () => (
    <View className="flex-1 items-center justify-center px-4">
      <View className="items-center">
        <Image
          source={images.Check}
          style={{ width: 150, height: 150 }}
        />
        <Text className="text-primary font-bold text-4xl mt-8">
          Upgrade Complete!
        </Text>
        <Text className="text-headings font-normal text-xl text-center mt-4">
          You are now a Level 2 member
        </Text>
        <Text className="text-textSecondary text-center mt-2">
          Enjoy enhanced features and higher limits
        </Text>
        
        {/* Benefits List */}
        <View className="mt-8 p-6 bg-green-50 rounded-xl w-full">
          <Text className="font-bold text-lg mb-4">Level 2 Benefits:</Text>
          <View className="space-y-2">
            <Text className="text-green-700">✓ Higher transaction limits</Text>
            <Text className="text-green-700">✓ Priority customer support</Text>
            <Text className="text-green-700">✓ Access to premium features</Text>
            <Text className="text-green-700">✓ Enhanced security features</Text>
            <Text className="text-green-700">✓ Exclusive offers and discounts</Text>
          </View>
        </View>
      </View>
    </View>
  );

  // Render Current Step
  const renderCurrentStep = () => {
    switch (currentStep) {
      case UpgradeStep.PERSONAL_INFO:
        return renderPersonalInfoStep();
      case UpgradeStep.ID_DOCUMENTS:
        return renderIDDocumentsStep();
      case UpgradeStep.FACE_RECOGNITION:
        return renderFaceRecognitionStep();
      case UpgradeStep.SUCCESS:
        return renderSuccessStep();
    }
  };

  // Get Button Text
  const getButtonText = () => {
    switch (currentStep) {
      case UpgradeStep.PERSONAL_INFO:
        return 'Continue to ID Upload';
      case UpgradeStep.ID_DOCUMENTS:
        return 'Continue to Face Recognition';
      case UpgradeStep.FACE_RECOGNITION:
        return 'Complete Upgrade';
      case UpgradeStep.SUCCESS:
        return 'Go to Dashboard';
      default:
        return 'Continue';
    }
  };

  // Is Step Valid
  const isStepValid = () => {
    switch (currentStep) {
      case UpgradeStep.PERSONAL_INFO:
        return formData.fullName.trim() && 
               formData.gender && 
               formData.dateOfBirth &&
               formData.address.county && 
               formData.address.district &&
               formData.nextOfKin.filter(kin => kin.name.trim() && kin.phone.trim()).length >= 2;
      case UpgradeStep.ID_DOCUMENTS:
        return (selectedDocuments.idFront && selectedDocuments.idBack) || 
               selectedDocuments.passport || 
               selectedDocuments.foreignId;
      case UpgradeStep.FACE_RECOGNITION:
        return isFaceVerified;
      case UpgradeStep.SUCCESS:
        return true;
      default:
        return false;
    }
  };

  return (
    <>
      <StatusBar style="light" />
      <BgPrimaryScreen
        screenTitle={`Upgrade to Level 2 ${currentStep !== UpgradeStep.SUCCESS ? `- Step ${currentStep}/4` : ''}`}
        onPress={handleBack}
        color="white"
      >
        {currentStep !== UpgradeStep.SUCCESS && renderStepIndicator()}

        {renderCurrentStep()}

        {currentStep !== UpgradeStep.SUCCESS && (
          <View className="px-4 pb-8">
            <TouchableOpacity
              disabled={submitting || !isStepValid()}
              onPress={handleNextStep}
              activeOpacity={0.7}
              className={`${submitting || !isStepValid() ? "bg-disabled" : "bg-greenPrimary"} rounded-lg py-3.5 px-4 mt-4`}
            >
              <Text className="text-white text-center font-bold text-lg">
                {submitting ? 'Processing...' : getButtonText()}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {currentStep === UpgradeStep.SUCCESS && (
          <View className="px-4 pb-8">
            <TouchableOpacity
              onPress={() => router.replace('/(tabs)')}
              className="bg-greenPrimary rounded-lg py-3.5 px-4 mt-4"
            >
              <Text className="text-white text-center font-bold text-lg">
                Explore New Features
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </BgPrimaryScreen>
    </>
  );
}