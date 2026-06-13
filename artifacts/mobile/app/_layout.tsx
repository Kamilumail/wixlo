import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ErrorBoundary } from "@/components/ErrorBoundary";
import { DesireProvider } from "@/context/DesireContext";
import { HeatProvider } from "@/context/HeatContext";
import { ChatProvider } from "@/context/ChatContext";
import { PerformProvider } from "@/context/PerformContext";
import { StoryProvider } from "@/context/StoryContext";
import { TasteProfileProvider, useTasteProfile } from "@/context/TasteProfileContext";

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

function OnboardingGate({ children }: { children: React.ReactNode }) {
  const { hasOnboarded, loading } = useTasteProfile();
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    if (loading) return;
    const inOnboarding = segments[0] === "onboarding";
    if (!hasOnboarded && !inOnboarding) {
      router.replace("/onboarding");
    }
  }, [hasOnboarded, loading, segments]);

  return <>{children}</>;
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) SplashScreen.hideAsync();
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <GestureHandlerRootView style={{ flex: 1 }}>
            <KeyboardProvider>
              <TasteProfileProvider>
                <HeatProvider>
                <StoryProvider>
                  <DesireProvider>
                  <PerformProvider>
                  <ChatProvider>
                    <OnboardingGate>
                      <Stack screenOptions={{ headerShown: false, animation: "fade" }}>
                        <Stack.Screen name="onboarding" options={{ animation: "fade" }} />
                        <Stack.Screen name="index" />
                        <Stack.Screen name="desire" options={{ animation: "slide_from_right" }} />
                        <Stack.Screen name="outline" options={{ animation: "slide_from_right" }} />
                        <Stack.Screen name="reader" options={{ animation: "slide_from_right" }} />
                        <Stack.Screen name="perform" options={{ animation: "slide_from_bottom" }} />
                        <Stack.Screen name="contacts" options={{ animation: "slide_from_right" }} />
                        <Stack.Screen name="chat-setup" options={{ animation: "slide_from_bottom" }} />
                        <Stack.Screen name="chat" options={{ animation: "slide_from_right" }} />
                        <Stack.Screen name="settings" options={{ animation: "slide_from_right" }} />
                      </Stack>
                    </OnboardingGate>
                  </ChatProvider>
                  </PerformProvider>
                  </DesireProvider>
                </StoryProvider>
                </HeatProvider>
              </TasteProfileProvider>
            </KeyboardProvider>
          </GestureHandlerRootView>
        </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
