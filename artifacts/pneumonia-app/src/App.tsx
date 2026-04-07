import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/lib/auth-context";
import NotFound from "@/pages/not-found";

import LoginPage from "@/pages/LoginPage";
import RegisterPage from "@/pages/RegisterPage";

import PatientDashboard from "@/pages/patient/Dashboard";
import PatientAppointments from "@/pages/patient/Appointments";
import NewAppointment from "@/pages/patient/NewAppointment";
import PatientXrayResults from "@/pages/patient/XrayResults";
import PatientMedicalRecords from "@/pages/patient/MedicalRecords";
import PatientMessages from "@/pages/patient/Messages";
import PatientPayments from "@/pages/patient/Payments";
import PatientPrescriptions from "@/pages/patient/Prescriptions";
import PatientSymptoms from "@/pages/patient/Symptoms";
import PatientProfile from "@/pages/patient/Profile";

import DoctorDashboard from "@/pages/doctor/Dashboard";
import DoctorPatients from "@/pages/doctor/Patients";
import DoctorAppointments from "@/pages/doctor/DoctorAppointments";
import DoctorXrayAnalysis from "@/pages/doctor/XrayAnalysis";
import DoctorMedicalRecords from "@/pages/doctor/DoctorMedicalRecords";
import DoctorPrescriptions from "@/pages/doctor/DoctorPrescriptions";
import DoctorMessages from "@/pages/doctor/DoctorMessages";

import AdminDashboard from "@/pages/admin/Dashboard";
import AdminUsers from "@/pages/admin/AdminUsers";
import AdminAppointments from "@/pages/admin/AdminAppointments";
import AuditLogs from "@/pages/admin/AuditLogs";
import AdminMessages from "@/pages/admin/AdminMessages";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30000 },
  },
});

function RoleRedirect() {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated) return <LoginPage />;
  if (user?.role === "patient") return <Redirect to="/patient/dashboard" />;
  if (user?.role === "doctor") return <Redirect to="/doctor/dashboard" />;
  if (user?.role === "admin") return <Redirect to="/admin/dashboard" />;
  return <LoginPage />;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={RoleRedirect} />
      <Route path="/register" component={RegisterPage} />

      {/* Patient Routes */}
      <Route path="/patient/dashboard" component={PatientDashboard} />
      <Route path="/patient/appointments/new" component={NewAppointment} />
      <Route path="/patient/appointments" component={PatientAppointments} />
      <Route path="/patient/xray-results" component={PatientXrayResults} />
      <Route path="/patient/records" component={PatientMedicalRecords} />
      <Route path="/patient/messages" component={PatientMessages} />
      <Route path="/patient/payments" component={PatientPayments} />
      <Route path="/patient/prescriptions" component={PatientPrescriptions} />
      <Route path="/patient/symptoms" component={PatientSymptoms} />
      <Route path="/patient/profile" component={PatientProfile} />

      {/* Doctor Routes */}
      <Route path="/doctor/dashboard" component={DoctorDashboard} />
      <Route path="/doctor/patients" component={DoctorPatients} />
      <Route path="/doctor/appointments" component={DoctorAppointments} />
      <Route path="/doctor/xray-analysis" component={DoctorXrayAnalysis} />
      <Route path="/doctor/medical-records" component={DoctorMedicalRecords} />
      <Route path="/doctor/prescriptions" component={DoctorPrescriptions} />
      <Route path="/doctor/messages" component={DoctorMessages} />

      {/* Admin Routes */}
      <Route path="/admin/dashboard" component={AdminDashboard} />
      <Route path="/admin/users" component={AdminUsers} />
      <Route path="/admin/appointments" component={AdminAppointments} />
      <Route path="/admin/audit-logs" component={AuditLogs} />
      <Route path="/admin/messages" component={AdminMessages} />

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
