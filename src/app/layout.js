import "./globals.css";
import { ToastProvider } from "../components/common/ToastProvider.js";
import { WorkloadProvider } from "../context/WorkloadContext.js";
import AppShell from "../components/layout/AppShell.js";

export const metadata = {
  title: "CloudWise - Cloud Service Model and Cost Advisor",
  description: "Choose a cloud service model, compare monthly costs and simulate auto-scaling using the ABES Cloud rate card.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <ToastProvider>
          <WorkloadProvider>
            <AppShell>{children}</AppShell>
          </WorkloadProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
