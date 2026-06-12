import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useState } from "react";

const PREMIUM_KEY = "litero_premium";

export function usePremium() {
  const [isPremium, setIsPremium] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem(PREMIUM_KEY).then((val) => {
      setIsPremium(val === "true");
      setLoading(false);
    });
  }, []);

  const unlock = useCallback(async () => {
    await AsyncStorage.setItem(PREMIUM_KEY, "true");
    setIsPremium(true);
  }, []);

  return { isPremium, loading, unlock };
}
