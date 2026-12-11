// src/contexts/AuthContext.jsx
import React, { createContext, useState, useContext, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useQueryClient } from "@tanstack/react-query";
import { authAPI } from "../api/auth";
import { usePrefetchAllData } from "../hooks/usePrefetchAllData";
import { deletePerson } from "../db/faceStore";

const AuthContext = createContext(null);

// The server is the source of truth for face registration. If it says this
// account has no registered face (e.g. an admin reset it or the user was
// deleted and recreated), drop any templates still stored on this phone so the
// app doesn't keep sending the user to Face Login.
const reconcileLocalFace = (userData) => {
  try {
    if (userData?.user_id == null) return;
    // Only act on an explicit "not registered"; a missing field changes nothing.
    if (userData.is_face_registered == null || userData.is_face_registered) {
      return;
    }
    deletePerson(String(userData.user_id));
  } catch (e) {
    console.warn("Failed to reconcile local face data:", e);
  }
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
};

export const AuthProvider = ({ children }) => {
  const queryClient = useQueryClient();
  const { prefetchAllData } = usePrefetchAllData();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const token = await AsyncStorage.getItem("access_token");
      const userData = await AsyncStorage.getItem("user");
      if (token && userData) {
        setUser(JSON.parse(userData));
        setIsAuthenticated(true);
        // Background prefetch
        prefetchAllData().catch((e) =>
          console.warn("Background prefetch failed:", e),
        );
      }
    } catch (error) {
      console.error("Failed to load user:", error);
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    try {
      const response = await authAPI.login(email, password);
      const { token, user: userData } = response.data;
      if (!token) {
        throw new Error("No token returned from server");
      }

      reconcileLocalFace(userData);

      await AsyncStorage.setItem("access_token", token);
      await AsyncStorage.setItem("user", JSON.stringify(userData));

      setUser(userData);
      setIsAuthenticated(true);

      // Background prefetch after login
      prefetchAllData().catch((e) =>
        console.warn("Login prefetch failed:", e),
      );

      return { success: true, user: userData };
    } catch (error) {
      console.error("Login error:", error.response?.data || error.message);
      return {
        success: false,
        error:
          error.response?.data?.message || error.message || "Login failed",
      };
    }
  };

  const logout = async () => {
    try {
      await authAPI.logout();
    } catch (error) {
      console.warn("Logout API error:", error);
    }
    await AsyncStorage.removeItem("access_token");
    await AsyncStorage.removeItem("user");
    setUser(null);
    setIsAuthenticated(false);
    queryClient.clear();
  };

  const updateUser = (updatedUser) => {
    setUser(updatedUser);
    AsyncStorage.setItem("user", JSON.stringify(updatedUser));
  };

  const value = {
    user,
    loading,
    isAuthenticated,
    login,
    logout,
    updateUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthProvider;