import { Navigate, Route, Routes } from 'react-router-dom';
import { DocsLayout } from './docs/DocsLayout';
import { BusinessHomePage } from './docs/pages/BusinessHomePage';
import { SalesPage } from './docs/pages/SalesPage';
import { BillingPage } from './docs/pages/BillingPage';
import { InventoryPage } from './docs/pages/InventoryPage';
import { ProductionPage } from './docs/pages/ProductionPage';
import { ShippingPage } from './docs/pages/ShippingPage';
import { AutomationsPage } from './docs/pages/AutomationsPage';
import { CollaborationPage } from './docs/pages/CollaborationPage';
import { ImportExportPage } from './docs/pages/ImportExportPage';
import { UsersRolesPage } from './docs/pages/UsersRolesPage';
import { SharingPage } from './docs/pages/SharingPage';
import { McpPage } from './docs/pages/McpPage';
import { SsoPage } from './docs/pages/SsoPage';
import { EmailPage } from './docs/pages/EmailPage';
import { DataPrivacyPage } from './docs/pages/DataPrivacyPage';
import { SecurityPage } from './docs/pages/SecurityPage';
import { SelfHostingPage } from './docs/pages/SelfHostingPage';
import { AppEventsPage } from './docs/pages/AppEventsPage';
import { BuildAppPage } from './docs/pages/BuildAppPage';
import { CliPage } from './docs/pages/CliPage';
import { CrossAppPage } from './docs/pages/CrossAppPage';
import { DolibarrMigrationPage } from './docs/pages/DolibarrMigrationPage';
import { ManifestPage } from './docs/pages/ManifestPage';
import { OverviewPage } from './docs/pages/OverviewPage';
import { SkillsPage } from './docs/pages/SkillsPage';
import { BusinessSuitePage } from './landing/BusinessSuitePage';
import { LandingPage } from './landing/LandingPage';
import { LoginPage } from './pages/LoginPage';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/business-suite" element={<BusinessSuitePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/docs" element={<DocsLayout />}>
        <Route index element={<OverviewPage />} />
        <Route path="build-an-app" element={<BuildAppPage />} />
        <Route path="manifest" element={<ManifestPage />} />
        <Route path="cross-app" element={<CrossAppPage />} />
        <Route path="cli" element={<CliPage />} />
        <Route path="dolibarr-migration" element={<DolibarrMigrationPage />} />
        <Route path="suite" element={<BusinessHomePage />} />
        <Route path="suite/sales" element={<SalesPage />} />
        <Route path="suite/billing" element={<BillingPage />} />
        <Route path="suite/inventory" element={<InventoryPage />} />
        <Route path="suite/production" element={<ProductionPage />} />
        <Route path="suite/shipping" element={<ShippingPage />} />
        <Route path="suite/automations" element={<AutomationsPage />} />
        <Route path="suite/collaboration" element={<CollaborationPage />} />
        <Route path="suite/import-export" element={<ImportExportPage />} />
        <Route path="admin/users-and-roles" element={<UsersRolesPage />} />
        <Route path="admin/sharing" element={<SharingPage />} />
        <Route path="admin/mcp" element={<McpPage />} />
        <Route path="admin/sso" element={<SsoPage />} />
        <Route path="admin/email" element={<EmailPage />} />
        <Route path="admin/data-privacy" element={<DataPrivacyPage />} />
        <Route path="admin/security" element={<SecurityPage />} />
        <Route path="admin/self-hosting" element={<SelfHostingPage />} />
        <Route path="app-events" element={<AppEventsPage />} />
        <Route path="skills" element={<SkillsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
