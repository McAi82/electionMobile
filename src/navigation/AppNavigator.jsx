// src/navigation/AppNavigator.jsx
import React from "react";
import { useAuth } from "../contexts/AuthContext";
import AuthNavigator from "./AuthNavigator";
import MainNavigator from "./MainNavigator";
import LoadingSpinner from "../components/common/LoadingSpinner";

const AppNavigator = () => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) return <LoadingSpinner />;

  // ✅ Force full unmount of the previous navigator tree by changing the key.
  // This releases the camera handle held by FaceLogin/FaceRegistration before
  // MainNavigator (and its VotingScreen) mounts.
  return isAuthenticated ? (
    <MainNavigator key="main" />
  ) : (
    <AuthNavigator key="auth" />
  );
};

export default AppNavigator;