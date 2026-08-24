import { queryClient } from "@/query/query-client";
import { AuthProvider } from "@/store/auth/AuthContext";
import { CareScopeProvider } from "@/store/care-scope/CareScopeContext";
import { MedicationPreviewProvider } from "@/store/medications/MedicationPreviewContext";
import { ToastProvider } from "@/store/ToastContext";
import { QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <CareScopeProvider>
            <MedicationPreviewProvider>
              <Stack />
            </MedicationPreviewProvider>
          </CareScopeProvider>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}
