import { useRef } from "react";
import { TextInput, View } from "react-native";

interface Props {
  value: string;
  onChange: (v: string) => void;
  autoFocus?: boolean;
}

export default function SixDigitInput({ value, onChange, autoFocus = true }: Props) {
  const refs = [
    useRef<TextInput>(null),
    useRef<TextInput>(null),
    useRef<TextInput>(null),
    useRef<TextInput>(null),
    useRef<TextInput>(null),
    useRef<TextInput>(null),
  ];

  const handleChange = (text: string, index: number) => {
    // Only take the last character entered
    const char = text.charAt(text.length - 1) || "";

    // Create new array with current value
    const newValueArray = value.split("");

    // Ensure array has 6 positions
    while (newValueArray.length < 6) {
      newValueArray.push("");
    }

    // Update the specific index
    newValueArray[index] = char;

    // Join back to string
    const joined = newValueArray.join("");
    onChange(joined);

    // Move to next input if text entered
    if (char && index < 5) {
      refs[index + 1].current?.focus();
    }

    // Move to previous input if text deleted (backspace)
    if (!char && text === "" && index > 0) {
      refs[index - 1].current?.focus();
    }
  };

  const handleKeyPress = (e: any, index: number) => {
    // Handle backspace when input is empty
    if (e.nativeEvent.key === 'Backspace' && !value[index] && index > 0) {
      // Clear the current input and move to previous
      const newValueArray = value.split("");
      newValueArray[index - 1] = "";
      onChange(newValueArray.join(""));
      refs[index - 1].current?.focus();
    }
  };

  return (
    <View className="flex-row justify-center gap-2 mt-6 px-4">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <TextInput
          key={i}
          ref={refs[i]}
          keyboardType="numeric"
          maxLength={1}
          value={value[i] || ""}
          onChangeText={(txt) => handleChange(txt, i)}
          onKeyPress={(e) => handleKeyPress(e, i)}
          autoFocus={autoFocus && i === 0 && !value.length}
          className="
            w-14 h-14 
            rounded-lg 
            border border-textSecondary
            text-center 
            text-2xl 
            text-textPrimary
            bg-white
          "
        />
      ))}
    </View>
  );
}