import { queryClient } from "@/query/query-client";
import { AppLockProvider } from "@/store/app-lock/AppLockContext";
import { AuthProvider } from "@/store/auth/AuthContext";
import { CareScopeProvider } from "@/store/care-scope/CareScopeContext";
import { MedicationLogProvider } from "@/store/medication-logs/MedicationLogContext";
import { NotificationProvider } from "@/store/notifications/NotificationContext";
import { TabPreferencesProvider } from "@/store/settings/TabPreferencesContext";
import { ToastProvider } from "@/store/ToastContext";
import { QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <AppLockProvider>
            <NotificationProvider>
              <CareScopeProvider>
              <TabPreferencesProvider>
                  <MedicationLogProvider>
                    <Stack screenOptions={{ headerShown: false }} />
                  </MedicationLogProvider>
              </TabPreferencesProvider>
              </CareScopeProvider>
            </NotificationProvider>
          </AppLockProvider>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}
