import React from 'react';
import { Outlet, Navigate, NavLink } from 'react-router-dom';
import useAuthStore from '../../store/useAuthStore';

// Simple placeholder layout for Phase 3. 
// In Phase 4, we will flesh out the Sidebar and Topbar.
export default function MainLayout() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isLoading = useAuthStore((state) => state.isLoading);
  const logout = useAuthStore((state) => state.logout);

  if (isLoading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" />;
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Sidebar Placeholder */}
      <div className="w-64 bg-card border-r hidden md:flex flex-col">
        <div className="p-4 border-b">
          <h1 className="text-xl font-bold text-primary">Pantry Manager</h1>
        </div>
        <nav className="flex-1 p-4 space-y-2">
          <NavLink to="/dashboard" className={({ isActive }) => `block p-2 font-medium rounded-md transition-colors ${isActive ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}>Dashboard</NavLink>
          <NavLink to="/pantry" className={({ isActive }) => `block p-2 font-medium rounded-md transition-colors ${isActive ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}>Pantry</NavLink>
          <NavLink to="/recipes" className={({ isActive }) => `block p-2 font-medium rounded-md transition-colors ${isActive ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}>Recipes</NavLink>
          <NavLink to="/settings" className={({ isActive }) => `block p-2 font-medium rounded-md transition-colors ${isActive ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}>Settings</NavLink>
        </nav>
        <div className="p-4 border-t">
          <button onClick={logout} className="w-full p-2 text-sm text-center text-destructive hover:bg-destructive/10 rounded-md font-medium">
            Log out
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex flex-col flex-1 overflow-hidden">
        {/* Topbar Placeholder */}
        <header className="h-16 bg-card border-b flex items-center justify-between px-4 md:px-6">
          <div className="md:hidden font-bold text-primary">Pantry Manager</div>
          <div className="hidden md:block font-medium">Welcome back!</div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
