import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useState } from "react";

const KEY = "litero_discreet_v1";

export function useDiscreetMode() {
  const [isDiscreet, setIsDiscreet] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY).then((v) => {
      if (v === "true") setIsDiscreet(true);
    });
  }, []);

  const toggle = useCallback(() => {
    setIsDiscreet((prev) => {
      const next = !prev;
      AsyncStorage.setItem(KEY, String(next));
      return next;
    });
  }, []);

  return { isDiscreet, toggle };
}
