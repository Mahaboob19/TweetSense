import { cloneElement } from "react";
import { Navigate } from "react-router-dom";

export default function BusinessRoute({ user, onUserUpdate, children }) {
  if (user?.account_type !== "business") {
    return <Navigate to="/dashboard" replace />;
  }
  return cloneElement(children, { user, onUserUpdate });
}
