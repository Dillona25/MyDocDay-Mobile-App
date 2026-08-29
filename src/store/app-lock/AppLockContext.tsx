import { PinKeypad } from "@/components/security/pin-keypad";
import { HapticButton } from "@/components/common/HapticButton";
import { useAuth } from "@/store/auth/AuthContext";
import { colors } from "@/theme/colors";
import { fonts, fontWeights } from "@/theme/fonts";
import {
  deleteAppLockPin,
  getAppLockPin,
  saveAppLockPin,
} from "@/store/app-lock/app-lock-storage";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ActivityIndicator,
  AppState,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from "react-native";

type AppLockContextValue = {
  changePin: (currentPin: string, newPin: string) => Promise<boolean>;
  disableAppLock: (pin: string) => Promise<boolean>;
  enableAppLock: (pin: string) => Promise<void>;
  isEnabled: boolean;
  isLoading: boolean;
  verifyPin: (pin: string) => Promise<boolean>;
};

const AppLockContext = createContext<AppLockContextValue | undefined>(
  undefined,
);

export function AppLockProvider({ children }: { children: ReactNode }) {
  const { signOut, user } = useAuth();
  const userId = user?.id;
  const [isEnabled, setIsEnabled] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLocked, setIsLocked] = useState(false);
  const enabledRef = useRef(false);

  useEffect(() => {
    let isCurrent = true;

    if (!userId) {
      setIsEnabled(false);
      setIsLocked(false);
      setIsLoading(false);
      enabledRef.current = false;
      return () => {
        isCurrent = false;
      };
    }

    setIsLoading(true);
    void getAppLockPin(userId)
      .then((pin) => {
        if (!isCurrent) return;
        const enabled = Boolean(pin);
        enabledRef.current = enabled;
        setIsEnabled(enabled);
        setIsLocked(enabled);
      })
      .catch(() => {
        if (!isCurrent) return;
        enabledRef.current = false;
        setIsEnabled(false);
        setIsLocked(false);
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [userId]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState !== "active" && enabledRef.current) setIsLocked(true);
    });

    return () => subscription.remove();
  }, []);

  const verifyPin = useCallback(
    async (pin: string) => {
      if (!userId) return false;
      return (await getAppLockPin(userId)) === pin;
    },
    [userId],
  );

  const enableAppLock = useCallback(
    async (pin: string) => {
      if (!userId) return;
      await saveAppLockPin(userId, pin);
      enabledRef.current = true;
      setIsEnabled(true);
    },
    [userId],
  );

  const disableAppLock = useCallback(
    async (pin: string) => {
      if (!userId || (await getAppLockPin(userId)) !== pin) return false;
      await deleteAppLockPin(userId);
      enabledRef.current = false;
      setIsEnabled(false);
      setIsLocked(false);
      return true;
    },
    [userId],
  );

  const changePin = useCallback(
    async (currentPin: string, newPin: string) => {
      if (!userId || (await getAppLockPin(userId)) !== currentPin) return false;
      await saveAppLockPin(userId, newPin);
      return true;
    },
    [userId],
  );

  const value = useMemo(
    () => ({
      changePin,
      disableAppLock,
      enableAppLock,
      isEnabled,
      isLoading,
      verifyPin,
    }),
    [changePin, disableAppLock, enableAppLock, isEnabled, isLoading, verifyPin],
  );

  if (userId && isLoading) {
    return (
      <SafeAreaView style={styles.loadingScreen}>
        <ActivityIndicator color={colors.secondary} />
      </SafeAreaView>
    );
  }

  if (userId && isLocked) {
    return (
      <AppLockContext.Provider value={value}>
        <LockedScreen
          onForgotPin={async () => {
            await deleteAppLockPin(userId);
            enabledRef.current = false;
            setIsEnabled(false);
            setIsLocked(false);
            await signOut();
          }}
          onUnlock={async (pin) => {
            if (!(await verifyPin(pin))) return false;
            setIsLocked(false);
            return true;
          }}
        />
      </AppLockContext.Provider>
    );
  }

  return (
    <AppLockContext.Provider value={value}>{children}</AppLockContext.Provider>
  );
}

export function useAppLock() {
  const context = useContext(AppLockContext);

  if (!context) {
    throw new Error("useAppLock must be used inside AppLockProvider.");
  }

  return context;
}

function LockedScreen({
  onForgotPin,
  onUnlock,
}: {
  onForgotPin: () => Promise<void>;
  onUnlock: (pin: string) => Promise<boolean>;
}) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (pin.length !== 5) return;

    let isCurrent = true;
    void onUnlock(pin).then((unlocked) => {
      if (!isCurrent || unlocked) return;
      setError("That PIN is not correct.");
      setPin("");
    });

    return () => {
      isCurrent = false;
    };
  }, [onUnlock, pin]);

  return (
    <SafeAreaView style={styles.lockedScreen}>
      <View style={styles.lockedContent}>
        <View style={styles.brandMark}>
          <Text style={styles.brandMarkText}>M</Text>
        </View>
        <PinKeypad
          error={error}
          onChange={(value) => {
            setError("");
            setPin(value);
          }}
          subtitle="Enter your five-digit PIN to view your care information."
          title="MyDocDay is locked"
          value={pin}
        />
        <HapticButton
          accessibilityRole="button"
          onPress={() => void onForgotPin()}
          style={styles.forgotButton}
        >
          <Text style={styles.forgotText}>Forgot PIN? Log out and reset it</Text>
        </HapticButton>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  loadingScreen: {
    alignItems: "center",
    backgroundColor: "#f4f7fa",
    flex: 1,
    justifyContent: "center",
  },
  lockedScreen: { backgroundColor: "#f4f7fa", flex: 1 },
  lockedContent: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 28,
    paddingVertical: 24,
  },
  brandMark: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: 10,
    height: 48,
    justifyContent: "center",
    marginBottom: 24,
    width: 48,
  },
  brandMarkText: {
    color: "#ffffff",
    fontFamily: fonts.heading,
    fontSize: 23,
    fontWeight: fontWeights.bold,
  },
  forgotButton: { marginTop: 24, padding: 10 },
  forgotText: {
    color: colors.primary,
    fontFamily: fonts.body,
    fontSize: 12,
    fontWeight: fontWeights.semibold,
  },
});
