import { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { apiRequest } from "@/lib/api-client";
import {
  clearAccessToken,
  getAccessToken,
  getTokenValidationPromise,
  getTokenValidationState,
  setTokenValidationPromise,
  setTokenValidationState,
} from "@/lib/auth";

type ValidationState = "checking" | "valid" | "invalid";

export function ProtectedRoute() {
  const location = useLocation();
  const token = getAccessToken();
  const [state, setState] = useState<ValidationState>(() => {
    if (!token) {
      return "invalid";
    }

    const cachedState = getTokenValidationState(token);

    if (cachedState === "valid") {
      return "valid";
    }

    if (cachedState === "invalid") {
      return "invalid";
    }

    return "checking";
  });

  useEffect(() => {
    if (!token) {
      setState("invalid");
      return;
    }

    const cachedState = getTokenValidationState(token);

    if (cachedState === "valid") {
      setState("valid");
      return;
    }

    if (cachedState === "invalid") {
      clearAccessToken();
      setState("invalid");
      return;
    }

    let active = true;
    setState("checking");

    const request =
      getTokenValidationPromise(token) ??
      apiRequest<{ valid: boolean }>("/auth/validate")
        .then(() => {
          setTokenValidationState(token, true);
          return true;
        })
        .catch(() => {
          setTokenValidationState(token, false);
          throw new Error("Token invalido");
        });

    if (!getTokenValidationPromise(token)) {
      setTokenValidationPromise(token, request);
    }

    request
      .then(() => {
        if (active) {
          setState("valid");
        }
      })
      .catch(() => {
        clearAccessToken();
        if (active) {
          setState("invalid");
        }
      });

    return () => {
      active = false;
    };
  }, [token]);

  if (!token && state !== "checking") {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (state === "checking") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f3f4f7] px-6 text-slate-600 dark:bg-slate-950 dark:text-slate-300">
        Preparando tu acceso...
      </div>
    );
  }

  if (state === "invalid") {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return <Outlet />;
}
