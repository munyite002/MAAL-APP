import { Stack } from "expo-router";
import { StatusBar } from 'expo-status-bar';

export default function LoansLayout() {
  return (
    <>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Loans" />
        <Stack.Screen name="apply" />
        <Stack.Screen name="status" />
      </Stack>
      <StatusBar style="auto" />
    </>
  )
}
