import { ReactNode } from "react";
import { Sidebar } from "./Sidebar";
import { useAuth } from "@/lib/auth-context";
import { Redirect } from "wouter";

interface AppLayoutProps {
  children: ReactNode;
  allowedRoles?: ("admin" | "doctor" | "patient")[];
}

export function AppLayout({ children, allowedRoles }: AppLayoutProps) {
  const { isAuthenticated, user } = useAuth();

  if (!isAuthenticated) return <Redirect to="/" />;
  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    const redirectTo = user.role === "patient" ? "/patient/dashboard"
      : user.role === "doctor" ? "/doctor/dashboard" : "/admin/dashboard";
    return <Redirect to={redirectTo} />;
  }

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  );
}
