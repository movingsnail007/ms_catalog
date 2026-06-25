import { useAuth } from "react-oidc-context";
import { Routes, Route, Link } from "react-router-dom";
import CatalogManager from "./CatalogManager";
import CatalogPage from "./CatalogPage";

function App() {
    const auth = useAuth();

    switch (auth.activeNavigator) {
        case "signinSilent":
            return <div className="p-4 text-center">Signing you in...</div>;
        case "signoutRedirect":
            return <div className="p-4 text-center">Signing you out...</div>;
    }

    if (auth.isLoading) {
        return <div className="p-4 text-center">Loading...</div>;
    }

    if (auth.error) {
        return (
            <div className="p-4 text-center text-red-500">
                Oops... {auth.error.message}
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-white text-gray-900 font-sans">
            <header className="bg-blue-800 text-white p-4 shadow-md flex justify-between items-center">
                <div className="flex items-center gap-6">
                    <h1 className="text-xl font-bold">Catalog Management</h1>
                    <nav className="flex gap-4">
                        <Link to="/" className="hover:text-blue-200">Dashboard</Link>
                        <Link to="/catalogs" className="hover:text-blue-200">Catalogs</Link>
                    </nav>
                </div>
                <div>
                    {auth.isAuthenticated ? (
                        <div className="flex items-center gap-4">
                            <span className="text-sm">
                                Logged in as{" "}
                                {auth.user?.profile.preferred_username ||
                                    auth.user?.profile.sub}
                            </span>
                            <button
                                onClick={() => void auth.removeUser()}
                                className="bg-red-600 hover:bg-red-700 px-3 py-1 rounded text-sm transition-colors"
                            >
                                Log out
                            </button>
                        </div>
                    ) : (
                        <button
                            onClick={() => void auth.signinRedirect()}
                            className="bg-green-600 hover:bg-green-700 px-4 py-2 rounded text-sm transition-colors"
                        >
                            Log in with Keycloak
                        </button>
                    )}
                </div>
            </header>

            <main className="container mx-auto p-4 mt-4">
                <Routes>
                    <Route path="/" element={<CatalogManager />} />
                    <Route path="/catalogs" element={<CatalogPage />} />
                </Routes>
            </main>
        </div>
    );
}

export default App;
