"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle } from "lucide-react";

import { useCredit } from "../hooks/useCredit";
import { CreditSummaryCards } from "./CreditSummaryCards";
import { CreditCustomerToolbar } from "./CreditCustomerToolbar";
import { CreditCustomerTable } from "./CreditCustomerTable";
import { CreditCustomerMobileCardList } from "./CreditCustomerMobileCardList";
import { CreditCustomerFormDialog } from "./CreditCustomerFormDialog";
import { CreditPaymentDialog } from "./CreditPaymentDialog";
import { CreditCustomerDetailsSheet } from "./CreditCustomerDetailsSheet";
import { CreditTransactionTable } from "./CreditTransactionTable";
import { CreditPaymentTable } from "./CreditPaymentTable";
import { CreditCustomer, CreditCustomerFormData } from "@/types/credit";

export function CreditManagementView() {
  const {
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
  } = useCredit();

  const [activeTab, setActiveTab] = React.useState("customers");

  // Dialog & Sheet States
  const [isCustomerFormOpen, setIsCustomerFormOpen] = React.useState(false);
  const [editingCustomer, setEditingCustomer] = React.useState<CreditCustomer | null>(null);
  
  const [isPaymentFormOpen, setIsPaymentFormOpen] = React.useState(false);
  const [paymentCustomer, setPaymentCustomer] = React.useState<CreditCustomer | null>(null);
  
  const [isDetailsOpen, setIsDetailsOpen] = React.useState(false);
  const [selectedCustomer, setSelectedCustomer] = React.useState<CreditCustomer | null>(null);

  const openNewCustomer = () => {
    setEditingCustomer(null);
    setIsCustomerFormOpen(true);
  };

  const openEditCustomer = (customer: CreditCustomer) => {
    setEditingCustomer(customer);
    setIsCustomerFormOpen(true);
  };

  const openPaymentForm = (customer: CreditCustomer) => {
    setPaymentCustomer(customer);
    setIsPaymentFormOpen(true);
  };

  const openCustomerDetails = (customer: CreditCustomer) => {
    setSelectedCustomer(customer);
    setIsDetailsOpen(true);
  };

  const handleCustomerSubmit = async (data: CreditCustomerFormData) => {
    if (editingCustomer) {
      await updateCustomer(editingCustomer.id, data);
      if (selectedCustomer?.id === editingCustomer.id) {
        // Optimistically update selected customer so details sheet reflects it immediately
        setSelectedCustomer((prev) => prev ? { ...prev, ...data } : null);
      }
    } else {
      await createCustomer(data);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <Skeleton className="h-8 w-64 mb-2" />
            <Skeleton className="h-4 w-96" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>
        <CreditSummaryCards summary={null} loading />
        <Skeleton className="h-[400px] w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <PageHeader
          title="Credit & Receivables"
          description="Check what customers owe and record payments in the credit ledger (Khata)"
        />
        <Button onClick={openNewCustomer} className="w-full sm:w-auto">
          <Plus className="mr-2 h-4 w-4" />
          Add Customer
        </Button>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error loading credit data</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Summary Cards */}
      <CreditSummaryCards summary={summary} />

      {/* Main Content Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="mb-4 bg-transparent border-b border-border w-full justify-start rounded-none h-auto p-0 space-x-6">
          <TabsTrigger 
            value="customers" 
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-2 py-3"
          >
            Customers
          </TabsTrigger>
          <TabsTrigger 
            value="transactions" 
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-2 py-3"
          >
            All Transactions
          </TabsTrigger>
          <TabsTrigger 
            value="payments" 
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-2 py-3"
          >
            All Payments
          </TabsTrigger>
        </TabsList>

        <TabsContent value="customers" className="space-y-4 mt-0">
          <CreditCustomerToolbar filter={filter} onFilterChange={handleFilter} />
          
          <div className="hidden md:block">
            <CreditCustomerTable
              customers={customers}
              sortField={sortField}
              sortDirection={sortDirection}
              onSort={handleSort}
              onView={openCustomerDetails}
              onEdit={openEditCustomer}
              onPayment={openPaymentForm}
            />
          </div>
          
          <div className="md:hidden">
            <CreditCustomerMobileCardList
              customers={customers}
              onView={openCustomerDetails}
              onEdit={openEditCustomer}
              onPayment={openPaymentForm}
            />
          </div>
        </TabsContent>

        <TabsContent value="transactions" className="mt-0">
          <div className="bg-card p-4 rounded-lg border border-border mb-4 flex justify-between items-center">
            <h3 className="font-medium text-sm text-muted-foreground">Recent Credit Transactions</h3>
          </div>
          <CreditTransactionTable transactions={transactions} customers={customers} />
        </TabsContent>

        <TabsContent value="payments" className="mt-0">
          <div className="bg-card p-4 rounded-lg border border-border mb-4 flex justify-between items-center">
            <h3 className="font-medium text-sm text-muted-foreground">Recent Payments Received</h3>
          </div>
          <CreditPaymentTable payments={payments} customers={customers} />
        </TabsContent>
      </Tabs>

      {/* Dialogs and Sheets */}
      <CreditCustomerFormDialog
        open={isCustomerFormOpen}
        onOpenChange={setIsCustomerFormOpen}
        onSubmit={handleCustomerSubmit}
        isMutating={isMutating}
        customer={editingCustomer}
      />

      <CreditPaymentDialog
        open={isPaymentFormOpen}
        onOpenChange={setIsPaymentFormOpen}
        onSubmit={recordPayment}
        isMutating={isMutating}
        customer={paymentCustomer}
      />

      <CreditCustomerDetailsSheet
        open={isDetailsOpen}
        onOpenChange={setIsDetailsOpen}
        customer={selectedCustomer}
        transactions={transactions}
        payments={payments}
        onEdit={openEditCustomer}
        onPayment={openPaymentForm}
        onToggleStatus={async (id, status) => {
          await updateCustomerStatus(id, status);
          setSelectedCustomer((prev) => prev ? { ...prev, status } : null);
        }}
      />
    </div>
  );
}
