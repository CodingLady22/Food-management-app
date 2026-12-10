import { Route, Routes } from "react-router";
import { AppLayout } from "./components/AppLayout";
import { GuestOnlyRoute } from "./components/GuestOnlyRoute";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { DashboardPage } from "./pages/dashboard/DashboardPage";
import { ExpiringPage } from "./pages/dashboard/ExpiringPage";
import { FridgeChefPage } from "./pages/fridge-chef/FridgeChefPage";
import { LandingPage } from "./pages/landing/LandingPage";
import { LoginPage } from "./pages/login/LoginPage";
import { NotFoundPage } from "./pages/not-found/NotFoundPage";
import { NotesPage } from "./pages/notes/NotesPage";
import { RecipesPage } from "./pages/recipes/RecipesPage";
import { SignupPage } from "./pages/signup/SignupPage";

export const App = (): JSX.Element => (
  <Routes>
    <Route element={<GuestOnlyRoute />}>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
    </Route>
    <Route element={<ProtectedRoute />}>
      <Route element={<AppLayout />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/dashboard/expiring" element={<ExpiringPage />} />
        <Route path="/fridge-chef" element={<FridgeChefPage />} />
        <Route path="/recipes" element={<RecipesPage />} />
        <Route path="/notes" element={<NotesPage />} />
      </Route>
    </Route>
    <Route path="*" element={<NotFoundPage />} />
  </Routes>
);
