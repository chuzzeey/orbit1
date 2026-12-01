"use client";

import { createContext, useContext } from "react";

export const DashboardContext = createContext(null);

export function useDashboard() {
  const context = useContext(DashboardContext);
  if (!context) {
    throw new Error("Dashboard pages must be rendered inside DashboardLayout.");
  }
  return context;
}
