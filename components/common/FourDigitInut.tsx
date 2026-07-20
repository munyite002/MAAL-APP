import { useRef } from "react";
import { View, TextInput } from "react-native";

interface Props {
  value: string;
  onChange: (v: string) => void;
}

export default function FourDigitInput({ value, onChange }: Props) {
  const refs = [
    useRef<TextInput>(null),
    useRef<TextInput>(null),
    useRef<TextInput>(null),
    useRef<TextInput>(null),
  ];

  const handleChange = (text: string, index: number) => {
    const newValue = value.split("");
    newValue[index] = text.charAt(text.length - 1) || "";
    const joined = newValue.join("");
    onChange(joined);

    if (text && index < 3) refs[index + 1].current?.focus();
    if (!text && index > 0) refs[index - 1].current?.focus();
  };

  return (
    <View className="flex-row justify-center gap-2 mt-6 px-4">
      {[0, 1, 2, 3].map((i) => (
        <TextInput
          key={i}
          ref={refs[i]}
          keyboardType="numeric"
          maxLength={1}
          value={value[i] || ""}
          onChangeText={(txt) => handleChange(txt, i)}
          className="
            w-16 h-16 
            rounded-full 
            border border-textSecondary
            text-center 
            text-3xl 
            text-textPrimary
          "
        />
      ))}
    </View>
  );
}