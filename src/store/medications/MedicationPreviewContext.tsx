import { useAuth } from "@/store/auth/AuthContext";
import { useCareScope } from "@/store/care-scope/CareScopeContext";
import type {
  MedicationScheduleUiModel,
  MedicationUiModel,
} from "@/types/medication";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

type AddPreviewMedicationInput = {
  careMemberId: number | null;
  endDate: string | null;
  form: string | null;
  instructions: string | null;
  name: string;
  notes: string | null;
  providerId: number | null;
  providerName: string | null;
  schedule: MedicationScheduleUiModel;
  startDate: string | null;
  strength: string | null;
};

type MedicationPreviewContextValue = {
  addMedication: (input: AddPreviewMedicationInput) => MedicationUiModel;
  error: string | null;
  isLoading: boolean;
  isPreview: true;
  medications: MedicationUiModel[];
};

const MedicationPreviewContext = createContext<
  MedicationPreviewContextValue | undefined
>(undefined);

export function MedicationPreviewProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { user } = useAuth();
  const { careMembers } = useCareScope();
  const [createdMedications, setCreatedMedications] = useState<
    MedicationUiModel[]
  >([]);
  const nextPreviewId = useRef(-2000);
  const previewMedications = useMemo(
    () => createPreviewMedications(user?.id ?? 0, careMembers),
    [careMembers, user?.id],
  );

  useEffect(() => {
    setCreatedMedications([]);
    nextPreviewId.current = -2000;
  }, [user?.id]);

  const addMedication = useCallback(
    (input: AddPreviewMedicationInput) => {
      const careMember = input.careMemberId
        ? careMembers.find((member) => member.id === input.careMemberId) ?? null
        : null;
      const timestamp = new Date().toISOString();
      const medication: MedicationUiModel = {
        id: nextPreviewId.current--,
        userId: user?.id ?? 0,
        careMemberId: careMember?.id ?? null,
        careMember: careMember
          ? {
              id: careMember.id,
              firstName: careMember.firstName,
              lastName: careMember.lastName,
              relationship: careMember.relationship,
            }
          : null,
        providerId: input.providerId,
        providerName: input.providerName,
        name: input.name.trim(),
        strength: input.strength,
        form: input.form,
        instructions: input.instructions,
        schedule: input.schedule,
        startDate: input.startDate,
        endDate: input.endDate,
        notes: input.notes,
        status: "active",
        createdAt: timestamp,
        updatedAt: timestamp,
      };

      setCreatedMedications((current) => [medication, ...current]);
      return medication;
    },
    [careMembers, user?.id],
  );
  const value = useMemo<MedicationPreviewContextValue>(
    () => ({
      addMedication,
      error: null,
      isLoading: false,
      isPreview: true,
      medications: [...createdMedications, ...previewMedications],
    }),
    [addMedication, createdMedications, previewMedications],
  );

  return (
    <MedicationPreviewContext.Provider value={value}>
      {children}
    </MedicationPreviewContext.Provider>
  );
}

export function useMedicationPreview() {
  const context = useContext(MedicationPreviewContext);

  if (!context) {
    throw new Error(
      "useMedicationPreview must be used inside MedicationPreviewProvider.",
    );
  }

  return context;
}

function createPreviewMedications(
  userId: number,
  careMembers: ReturnType<typeof useCareScope>["careMembers"],
): MedicationUiModel[] {
  const firstCareMember = careMembers[0];
  const familySummary = firstCareMember
    ? {
        id: firstCareMember.id,
        firstName: firstCareMember.firstName,
        lastName: firstCareMember.lastName,
        relationship: firstCareMember.relationship,
      }
    : null;
  const familyMedication: MedicationUiModel[] = familySummary
    ? [
        {
          id: -1002,
          userId,
          careMemberId: familySummary.id,
          careMember: familySummary,
          providerId: null,
          providerName: null,
          name: "Example Medication B",
          strength: "Label strength",
          form: "Capsule",
          instructions: "User-entered label instructions",
          schedule: {
            cadenceType: "weekly",
            daysOfWeek: [1, 3, 5],
            intervalDays: null,
            reminderTimes: ["18:00"],
          },
          startDate: null,
          endDate: null,
          notes: null,
          status: "active",
          createdAt: "2026-01-02T00:00:00.000Z",
          updatedAt: "2026-01-02T00:00:00.000Z",
        },
      ]
    : [];

  return [
    {
      id: -1001,
      userId,
      careMemberId: null,
      careMember: null,
      providerId: null,
      providerName: null,
      name: "Example Medication A",
      strength: "Label strength",
      form: "Tablet",
      instructions: "User-entered label instructions",
      schedule: {
        cadenceType: "daily",
        daysOfWeek: [],
        intervalDays: null,
        reminderTimes: ["08:00", "20:00"],
      },
      startDate: null,
      endDate: null,
      notes: null,
      status: "active",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    },
    ...familyMedication,
    {
      id: -1003,
      userId,
      careMemberId: null,
      careMember: null,
      providerId: null,
      providerName: null,
      name: "Example As-Needed Medication",
      strength: null,
      form: null,
      instructions: null,
      schedule: {
        cadenceType: "as_needed",
        daysOfWeek: [],
        intervalDays: null,
        reminderTimes: [],
      },
      startDate: null,
      endDate: null,
      notes: null,
      status: "paused",
      createdAt: "2026-01-03T00:00:00.000Z",
      updatedAt: "2026-01-03T00:00:00.000Z",
    },
    {
      id: -1004,
      userId,
      careMemberId: null,
      careMember: null,
      providerId: null,
      providerName: null,
      name: "Example Completed Medication",
      strength: null,
      form: null,
      instructions: null,
      schedule: {
        cadenceType: "none",
        daysOfWeek: [],
        intervalDays: null,
        reminderTimes: [],
      },
      startDate: null,
      endDate: null,
      notes: null,
      status: "completed",
      createdAt: "2026-01-04T00:00:00.000Z",
      updatedAt: "2026-01-04T00:00:00.000Z",
    },
  ];
}
