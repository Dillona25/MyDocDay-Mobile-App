import { queryClient } from "@/query/query-client";
import { AppLockProvider } from "@/store/app-lock/AppLockContext";
import { AuthProvider } from "@/store/auth/AuthContext";
import { CareScopeProvider } from "@/store/care-scope/CareScopeContext";
import { ToastProvider } from "@/store/ToastContext";
import { MedicationLogProvider } from "@/store/medication-logs/MedicationLogContext";
import { QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <AppLockProvider>
            <CareScopeProvider>
              <MedicationLogProvider>
                <Stack />
              </MedicationLogProvider>
            </CareScopeProvider>
          </AppLockProvider>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}
