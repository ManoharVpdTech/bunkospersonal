import * as React from "react";
import { useAuth } from "@/lib/auth/AuthContext";
import { creditService } from "../services/creditService";
import {
  CreditCustomer,
  CreditTransaction,
  CreditPayment,
  CreditSummaryMetrics,
  CreditFilter,
  CreditSortField,
  CreditSortDirection,
  CreditCustomerFormData,
  CreditPaymentFormData,
  CreditAgingBucket,
} from "@/types/credit";

export function useCredit() {
  const { user } = useAuth();

  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [isMutating, setIsMutating] = React.useState(false);

  const [customers, setCustomers] = React.useState<CreditCustomer[]>([]);
  const [transactions, setTransactions] = React.useState<CreditTransaction[]>([]);
  const [payments, setPayments] = React.useState<CreditPayment[]>([]);
  const [summary, setSummary] = React.useState<CreditSummaryMetrics | null>(null);

  const [filter, setFilter] = React.useState<CreditFilter>({ status: "ALL", customerType: "ALL" });
  const [sortField, setSortField] = React.useState<CreditSortField>("updatedAt");
  const [sortDirection, setSortDirection] = React.useState<CreditSortDirection>("desc");

  const isDealer = user?.role === "DEALER_OWNER";
  const isManager = user?.role === "STATION_MANAGER";
  
  // The backend also verifies this against the authenticated user's dealer.
  const dealerId = user?.dealerId ?? "";

  const fetchData = React.useCallback(async () => {
    // Attendants should not use this hook or get credit data unless explicitly allowed.
    // For now, if not dealer or manager, return empty
    if (!isDealer && !isManager) {
      setLoading(false);
      return;
    }

    try {
      const [custs, txns, pymts, sum] = await Promise.all([
        creditService.getCustomers(dealerId, filter, sortField, sortDirection),
        creditService.getAllTransactions(dealerId),
        creditService.getAllPayments(dealerId),
        creditService.getSummaryMetrics(dealerId),
      ]);
      setCustomers(custs);
      setTransactions(txns);
      setPayments(pymts);
      setSummary(sum);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load credit data");
    } finally {
      setLoading(false);
    }
  }, [dealerId, filter, sortField, sortDirection, isDealer, isManager]);

  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    fetchData();
  }, [fetchData]);

  const handleFilter = React.useCallback((newFilter: Partial<CreditFilter>) => {
    setFilter((prev) => ({ ...prev, ...newFilter }));
  }, []);

  const handleSort = React.useCallback((field: CreditSortField) => {
    setSortField((prev) => {
      if (prev === field) {
        setSortDirection((d) => (d === "asc" ? "desc" : "asc"));
        return field;
      }
      setSortDirection("asc");
      return field;
    });
  }, []);

  const createCustomer = React.useCallback(
    async (data: CreditCustomerFormData) => {
      if (!user || (!isDealer && !isManager)) return;
      setIsMutating(true);
      try {
        await creditService.createCustomer(dealerId, data);
        await fetchData();
      } finally {
        setIsMutating(false);
      }
    },
    [dealerId, fetchData, user, isDealer, isManager]
  );

  const updateCustomer = React.useCallback(
    async (id: string, data: Partial<CreditCustomerFormData>) => {
      setIsMutating(true);
      try {
        await creditService.updateCustomer(id, data);
        await fetchData();
      } finally {
        setIsMutating(false);
      }
    },
    [fetchData]
  );

  const updateCustomerStatus = React.useCallback(
    async (id: string, status: CreditCustomer["status"]) => {
      setIsMutating(true);
      try {
        await creditService.updateCustomerStatus(id, status);
        await fetchData();
      } finally {
        setIsMutating(false);
      }
    },
    [fetchData]
  );

  const recordPayment = React.useCallback(
    async (data: CreditPaymentFormData) => {
      if (!user || (!isDealer && !isManager)) return;
      setIsMutating(true);
      try {
        await creditService.recordPayment(dealerId, user.id, data);
        await fetchData();
      } finally {
        setIsMutating(false);
      }
    },
    [dealerId, user, fetchData, isDealer, isManager]
  );

  const getAging = React.useCallback(async (customerId: string): Promise<CreditAgingBucket> => {
    return creditService.getAging(customerId);
  }, []);

  return {
    loading,
    error,
    isMutating,
    customers,
    transactions,
    payments,
    summary,
    filter,
    sortField,
    sortDirection,
    handleFilter,
    handleSort,
    createCustomer,
    updateCustomer,
    updateCustomerStatus,
    recordPayment,
    getAging,
    fetchData,
  };
}
