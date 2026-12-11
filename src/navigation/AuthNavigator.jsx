// src/navigation/AuthNavigator.jsx
import React from "react";
import { createStackNavigator } from "@react-navigation/stack";
import LoginScreen from "../screens/auth/LoginScreen";
import SplashScreen from "../screens/auth/SplashScreen";
import ForgotPasswordScreen from "../screens/auth/ForgotPasswordScreen";
import ResetPasswordScreen from "../screens/auth/ResetPasswordScreen";
import FaceRegistrationScreen from "../screens/auth/FaceRegistrationScreen";
import FaceLoginScreen from "../screens/auth/FaceLoginScreen";
import IdVerificationScreen from "../screens/auth/IdVerificationScreen";
import GuideScreen from "../screens/auth/GuideScreen";
import withSafeArea from "./withSafeArea";

// ✅ Every auth screen is wrapped in a SafeAreaView (module level).
// The 2nd argument is the strip color behind the system bar — set it to
// match each screen's own background.
const Splash = withSafeArea(SplashScreen);
const Login = withSafeArea(LoginScreen);
const ForgotPassword = withSafeArea(ForgotPasswordScreen);
const ResetPassword = withSafeArea(ResetPasswordScreen);
const FaceRegistration = withSafeArea(FaceRegistrationScreen, "#0b1120");
const FaceLogin = withSafeArea(FaceLoginScreen, "#0b1120");
const IdVerification = withSafeArea(IdVerificationScreen, "#0b1120");
const Guide = withSafeArea(GuideScreen);

const Stack = createStackNavigator();

const AuthNavigator = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        // ✅ Force screens to fully unmount when navigating away
        unmountOnBlur: true,
      }}
      initialRouteName="Splash"
    >
      <Stack.Screen name="Splash" component={Splash} />
      <Stack.Screen name="Login" component={Login} />
      <Stack.Screen name="ForgotPassword" component={ForgotPassword} />
      <Stack.Screen name="ResetPassword" component={ResetPassword} />
      <Stack.Screen
        name="FaceRegistration"
        component={FaceRegistration}
        options={{ unmountOnBlur: true }}
      />
      <Stack.Screen
        name="FaceLogin"
        component={FaceLogin}
        options={{ unmountOnBlur: true }}
      />
      <Stack.Screen
        name="IdVerification"
        component={IdVerification}
        options={{ unmountOnBlur: true }}
      />
      <Stack.Screen name="Guide" component={Guide} />
    </Stack.Navigator>
  );
};

export default AuthNavigator;