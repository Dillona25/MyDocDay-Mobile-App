import { useAuth } from "@/store/auth/AuthContext";
import type {
  MedicationLogEntry,
  MedicationLogEntryInput,
} from "@/types/medication-log";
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

type MedicationLogContextValue = {
  addEntry: (input: MedicationLogEntryInput) => MedicationLogEntry;
  deleteEntry: (entryId: string) => void;
  deleteEntriesForMedication: (medicationId: number) => void;
  entries: MedicationLogEntry[];
  updateEntry: (
    entryId: string,
    input: MedicationLogEntryInput,
  ) => void;
};

const MedicationLogContext = createContext<
  MedicationLogContextValue | undefined
>(undefined);

export function MedicationLogProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [entries, setEntries] = useState<MedicationLogEntry[]>([]);
  const previousUserId = useRef<number | null>(user?.id ?? null);

  useEffect(() => {
    const nextUserId = user?.id ?? null;

    if (previousUserId.current !== nextUserId) {
      setEntries([]);
      previousUserId.current = nextUserId;
    }
  }, [user?.id]);

  const addEntry = useCallback((input: MedicationLogEntryInput) => {
    const now = new Date().toISOString();
    const entry: MedicationLogEntry = {
      ...input,
      careTaskId: input.careTaskId ?? null,
      description: input.description.trim(),
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      createdAt: now,
      updatedAt: now,
    };

    setEntries((current) => [entry, ...current]);
    return entry;
  }, []);

  const updateEntry = useCallback(
    (entryId: string, input: MedicationLogEntryInput) => {
      setEntries((current) =>
        current.map((entry) => {
          if (entry.id !== entryId) return entry;

          return {
            ...entry,
            ...input,
            description: input.description.trim(),
            updatedAt: new Date().toISOString(),
          };
        }),
      );
    },
    [],
  );

  const deleteEntry = useCallback((entryId: string) => {
    setEntries((current) => current.filter((entry) => entry.id !== entryId));
  }, []);

  const deleteEntriesForMedication = useCallback((medicationId: number) => {
    setEntries((current) =>
      current.filter((entry) => entry.medicationId !== medicationId),
    );
  }, []);

  const value = useMemo(
    () => ({
      addEntry,
      deleteEntry,
      deleteEntriesForMedication,
      entries,
      updateEntry,
    }),
    [
      addEntry,
      deleteEntry,
      deleteEntriesForMedication,
      entries,
      updateEntry,
    ],
  );

  return (
    <MedicationLogContext.Provider value={value}>
      {children}
    </MedicationLogContext.Provider>
  );
}

export function useMedicationLogs() {
  const context = useContext(MedicationLogContext);

  if (!context) {
    throw new Error(
      "useMedicationLogs must be used inside MedicationLogProvider.",
    );
  }

  return context;
}
