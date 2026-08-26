import {
  defaultDashboardWidgetOrder,
  getDashboardWidgetOrder,
  saveDashboardWidgetOrder,
  type DashboardWidgetId,
} from "@/store/dashboard/dashboard-widget-order";
import { useAuth } from "@/store/auth/AuthContext";
import { useCallback, useEffect, useState } from "react";

export function useDashboardWidgetOrder() {
  const { user } = useAuth();
  const [order, setOrder] = useState<DashboardWidgetId[]>([
    ...defaultDashboardWidgetOrder,
  ]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isCurrent = true;

    if (!user) {
      setOrder([...defaultDashboardWidgetOrder]);
      setIsLoading(false);
      return () => {
        isCurrent = false;
      };
    }

    setIsLoading(true);
    void getDashboardWidgetOrder(user.id)
      .then((storedOrder) => {
        if (isCurrent) setOrder(storedOrder);
      })
      .catch(() => {
        if (isCurrent) setOrder([...defaultDashboardWidgetOrder]);
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [user]);

  const persistOrder = useCallback(
    async (nextOrder: DashboardWidgetId[]) => {
      setOrder(nextOrder);

      if (user) {
        await saveDashboardWidgetOrder(user.id, nextOrder);
      }
    },
    [user],
  );

  return { isLoading, order, persistOrder };
}
