import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const TOKEN_KEY = "learning_lab_mobile_token";

// Keychain (iOS) / Keystore-backed storage (Android). Web has no secure store, so it keeps AsyncStorage.
const hasSecureStore = Platform.OS === "ios" || Platform.OS === "android";

export async function readToken(): Promise<string | null> {
  if (!hasSecureStore) return AsyncStorage.getItem(TOKEN_KEY);

  const secure = await SecureStore.getItemAsync(TOKEN_KEY);
  if (secure) return secure;

  // One-time migration of tokens saved in plain AsyncStorage by app versions before 1.0.1.
  const legacy = await AsyncStorage.getItem(TOKEN_KEY);
  if (legacy) {
    await SecureStore.setItemAsync(TOKEN_KEY, legacy);
    await AsyncStorage.removeItem(TOKEN_KEY);
  }
  return legacy;
}

export async function writeToken(token: string | null): Promise<void> {
  if (!hasSecureStore) {
    if (token) await AsyncStorage.setItem(TOKEN_KEY, token);
    else await AsyncStorage.removeItem(TOKEN_KEY);
    return;
  }

  if (token) {
    await SecureStore.setItemAsync(TOKEN_KEY, token);
  } else {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  }
  await AsyncStorage.removeItem(TOKEN_KEY);
}
