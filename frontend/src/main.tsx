import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { AuthProvider } from "react-oidc-context";
import { BrowserRouter } from "react-router-dom";
import "./index.css";
import App from "./App.tsx";

const oidcConfig = {
    authority: import.meta.env.VITE_KEYCLOAK_URL
        ? `${import.meta.env.VITE_KEYCLOAK_URL}/realms/catalog-realm`
        : "http://localhost:8080/realms/catalog-realm",
    client_id: "catalog-frontend",
    redirect_uri: window.location.origin,
    onSigninCallback: () => {
        window.history.replaceState(
            {},
            document.title,
            window.location.pathname,
        );
    },
};

createRoot(document.getElementById("root")!).render(
    <StrictMode>
        <AuthProvider {...oidcConfig}>
            <BrowserRouter>
                <App />
            </BrowserRouter>
        </AuthProvider>
    </StrictMode>,
);
