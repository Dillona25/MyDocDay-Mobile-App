import { useAuth } from "@/store/auth/AuthContext";
import {
  defaultSelectedTabs,
  getSelectedTabs,
  normalizeSelectedTabs,
  saveSelectedTabs,
  type CustomizableTabId,
} from "@/store/settings/tab-preferences";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type TabPreferencesContextValue = {
  isLoading: boolean;
  saveTabs: (tabs: CustomizableTabId[]) => Promise<void>;
  selectedTabs: CustomizableTabId[];
};

const TabPreferencesContext = createContext<
  TabPreferencesContextValue | undefined
>(undefined);

export function TabPreferencesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id;
  const [selectedTabs, setSelectedTabs] = useState<CustomizableTabId[]>([
    ...defaultSelectedTabs,
  ]);
  const [isLoading, setIsLoading] = useState(Boolean(user));

  useEffect(() => {
    let isCurrent = true;

    if (!userId) {
      setSelectedTabs([...defaultSelectedTabs]);
      setIsLoading(false);
      return () => {
        isCurrent = false;
      };
    }

    setIsLoading(true);
    void getSelectedTabs(userId)
      .then((tabs) => {
        if (isCurrent) setSelectedTabs(tabs);
      })
      .catch(() => {
        if (isCurrent) setSelectedTabs([...defaultSelectedTabs]);
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [userId]);

  const saveTabs = useCallback(
    async (tabs: CustomizableTabId[]) => {
      if (!userId) throw new Error("Sign in to save navigation preferences.");

      const normalizedTabs = normalizeSelectedTabs(tabs);
      await saveSelectedTabs(userId, normalizedTabs);
      setSelectedTabs(normalizedTabs);
    },
    [userId],
  );

  const value = useMemo(
    () => ({ isLoading, saveTabs, selectedTabs }),
    [isLoading, saveTabs, selectedTabs],
  );

  return (
    <TabPreferencesContext.Provider value={value}>
      {children}
    </TabPreferencesContext.Provider>
  );
}

export function useTabPreferences() {
  const context = useContext(TabPreferencesContext);

  if (!context) {
    throw new Error(
      "useTabPreferences must be used inside TabPreferencesProvider.",
    );
  }

  return context;
}
