import { deleteAppLockPin } from "@/store/app-lock/app-lock-storage";
import { deleteCareScope } from "@/store/care-scope/care-scope-storage";
import { deleteDashboardWidgetOrder } from "@/store/dashboard/dashboard-widget-order";
import { deleteMedicationOrder } from "@/store/medications/medication-order-storage";
import { deleteLocalNotificationPreferences } from "@/store/settings/notification-preferences";
import { deleteSelectedTabs } from "@/store/settings/tab-preferences";

// Account deletion removes preferences that ordinary sign-out intentionally keeps.
export async function clearDeletedAccountLocalData(userId: number) {
  await Promise.allSettled([
    deleteAppLockPin(userId),
    deleteCareScope(userId),
    deleteDashboardWidgetOrder(userId),
    deleteMedicationOrder(userId),
    deleteLocalNotificationPreferences(userId),
    deleteSelectedTabs(userId),
  ]);
}
