import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Platform, Text, TextInput, TouchableOpacity, View } from 'react-native';
import axios from "axios";
import { SafeAreaView } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import { useGlobalContext } from '../context/GlobalProvider';
import { generateXref } from '../Utils/generateXref';
import { verifySecurityQuestions } from './api/auth';

interface SecurityQuestionsScreenProps {
  cif: string;
  onSuccess: () => void;
  phoneNumber: string;
}

const SecurityQuestionsScreen: React.FC<SecurityQuestionsScreenProps> = ({ cif, phoneNumber, onSuccess }) => {
  const { t } = useTranslation();
  const { deviceId, location, clientId } = useGlobalContext();

  // For simplicity, hardcoded questions from backend. Ideally, fetch them dynamically.
  const questions = [
    "What's your pet name?",
    "What's your favourite car?",
    "What's the name of your best friend?"
  ];

  const [answers, setAnswers] = useState(Array(questions.length).fill(''));
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (index: number, value: string) => {
    const newAnswers = [...answers];
    newAnswers[index] = value;
    setAnswers(newAnswers);
  };

  const handleSubmit = async () => {

    if (answers.some(ans => ans.trim() === '')) {
      Alert.alert(t('common_phrases.error'), t('security_questions.error_answers_required'));
      return;
    }

    setSubmitting(true);

    try {
      const payload = {
        txntimestamp: new Date().toISOString(),
        xref: generateXref(),
        transactionDetails: {
          direction: "0200",
          transactionType: "SECURITY_QUESTIONS_VERIFICATION",
          transactionCode: "SECURITY_QUESTIONS_VERIFY",
          hostCode: "MOBILE",
          phoneNumber: phoneNumber,
          securityQuestions: [
            { questionAsked1: questions[0], questionAnswered1: answers[0] },
            { questionAsked2: questions[1], questionAnswered2: answers[1] },
            { questionAsked3: questions[2], questionAnswered3: answers[2] },
          ]
        },
        channelDetails: {
          host: Platform.OS === 'ios' ? 'iOS' : 'Android',
          geolocation: `${location.latitude || '-1.2921'},${location.longitude || '36.8219'}`,
          userAgent: Platform.OS,
          userAgentVersion: '1.0',
          channel: 'MOBILE',
          clientId,
          deviceId,
        }
      };

      console.log('Verifying security questions with payload:', JSON.stringify(payload, null, 2));

      const response = await verifySecurityQuestions(payload);
      console.log('Security questions response:', JSON.stringify(response?.data, null, 2));

      if (response?.data?.response_code === '00') {
        Toast.show({
          type: 'success',
          text1: t('common_phrases.success'),
          text2: t('security_questions.success_saved')
        });
        onSuccess();
      } else {
        const msg = response.data?.response?.response || t('security_questions.error_answers_required');
        Toast.show({
          type: 'error',
          text1: t('common_phrases.error'),
          text2: msg
        });
      }
    } catch (error) {
      if (axios.isAxiosError(error)) {
            console.error('Security questions 400 response:', JSON.stringify(error.response?.data, null, 2));

            const msg = error.response?.data?.response?.response
                || error.response?.data?.response?.error_data
                || error.response?.data?.message
                || t('security_questions.error_answers_required');

            Toast.show({
                type: 'error',
                text1: t('common_phrases.error'),
                text2: msg
            });
        } else {
            console.error('Unknown error:', error);
            Toast.show({
                type: 'error',
                text1: t('common_phrases.error'),
                text2: t('security_questions.error_answers_required')
            });
        }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['bottom']}>
      <View className="px-4 py-6 flex-1">
        <Text className="text-xl font-bold mb-4">{t('security_questions.title')}</Text>

        {questions.map((q, i) => (
          <View key={i} className="mb-4">
            <Text className="text-gray-700 mb-1">{q}</Text>
            <TextInput
              value={answers[i]}
              onChangeText={(text) => handleChange(i, text)}
              placeholder={t('security_questions.answer_placeholder')}
              className="border border-gray-300 rounded-lg px-3 py-2"
              placeholderTextColor="#9ca3af"
            />
          </View>
        ))}

        <TouchableOpacity
          onPress={handleSubmit}
          disabled={submitting}
          className={`rounded-lg py-3 px-4 mt-4 ${submitting ? 'bg-gray-400' : 'bg-greenSecondary'}`}
        >
          <Text className="text-white font-bold text-center">
            {submitting ? t('signup.buttons.processing') : t('signup.buttons.continue')}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

export default SecurityQuestionsScreen;
