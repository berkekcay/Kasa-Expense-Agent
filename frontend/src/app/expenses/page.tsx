import type { Metadata } from "next";
import { Suspense } from "react";
import { ExpensesHeader, ExpensesView } from "@/features/expenses/ExpensesView";

export const metadata: Metadata = { title: "Expenses" };

export default function ExpensesPage() {
  return (
    <>
      <ExpensesHeader />
      {/* The filters come from the query string, which is only known at request time. */}
      <Suspense>
        <ExpensesView />
      </Suspense>
    </>
  );
}
