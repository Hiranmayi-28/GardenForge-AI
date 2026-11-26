import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { LandingPage } from './pages/LandingPage';
import { Dashboard } from './pages/Dashboard';
import { SketchStudio } from './pages/SketchStudio';
import { GardenEditor3D } from './pages/GardenEditor3D';
import { AIRenderer } from './pages/AIRenderer';
import { Gallery } from './pages/Gallery';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route
          path="/dashboard"
          element={
            <AppShell>
              <Dashboard />
            </AppShell>
          }
        />
        <Route
          path="/editor-3d"
          element={
            <AppShell>
              <GardenEditor3D />
            </AppShell>
          }
        />
        <Route
          path="/sketch-studio"
          element={
            <AppShell>
              <SketchStudio />
            </AppShell>
          }
        />
        <Route
          path="/ai-renderer"
          element={
            <AppShell>
              <AIRenderer />
            </AppShell>
          }
        />
        <Route
          path="/gallery"
          element={
            <AppShell>
              <Gallery />
            </AppShell>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
