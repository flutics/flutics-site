import { Navigate, Route, Routes } from 'react-router-dom';
import { DocsLayout } from './docs/DocsLayout';
import { BuildAppPage } from './docs/pages/BuildAppPage';
import { CliPage } from './docs/pages/CliPage';
import { CrossAppPage } from './docs/pages/CrossAppPage';
import { DolibarrMigrationPage } from './docs/pages/DolibarrMigrationPage';
import { ManifestPage } from './docs/pages/ManifestPage';
import { OverviewPage } from './docs/pages/OverviewPage';
import { SkillsPage } from './docs/pages/SkillsPage';
import { LandingPage } from './landing/LandingPage';
import { LoginPage } from './pages/LoginPage';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/docs" element={<DocsLayout />}>
        <Route index element={<OverviewPage />} />
        <Route path="build-an-app" element={<BuildAppPage />} />
        <Route path="manifest" element={<ManifestPage />} />
        <Route path="cross-app" element={<CrossAppPage />} />
        <Route path="cli" element={<CliPage />} />
        <Route path="dolibarr-migration" element={<DolibarrMigrationPage />} />
        <Route path="skills" element={<SkillsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
