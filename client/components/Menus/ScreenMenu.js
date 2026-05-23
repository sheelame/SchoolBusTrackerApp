import { View, Text } from 'react-native'
import React, { useContext } from 'react'
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Home from '../../screens/Home';
import Register from '../../screens/auth/Register';
import Login from '../../screens/auth/Login';
import { AuthContext } from '../../context/authContext';
import HeaderMenu from './HeaderMenu';
import Students from '../../screens/Students';
import Account from '../../screens/Account';
import Profile from '../../screens/Profile';
import Notifications from '../../screens/Notifications';
import Admin from '../../screens/Admin';
import ParentHome from '../../screens/ParentHome';


const Stack = createNativeStackNavigator();

const ScreenMenu = () => {
  // global state
  const [state] = useContext(AuthContext);

  // auth condition
  const authenticatedUser = state?.user && state?.token;
  const userRole = state?.user?.role;

  // FUNCTION TO DECIDE THE STARTING SCREEN
  const getInitialRoute = () => {
    if (!authenticatedUser) return "Login";
    if (userRole === 'driver') return "Home";
    if (userRole === 'parent') return "ParentHome";
    if (userRole === 'admin') return "Admin";
    return "Login"; // Fallback
  };

  return (
    <Stack.Navigator initialRouteName={getInitialRoute()}>
      {!authenticatedUser ? (
        // --- 1. UNAUTHENTICATED STACK ---
        <>
          <Stack.Screen
            name="Login"
            component={Login}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="Register"
            component={Register}
            options={{ headerShown: false }}
          />
        </>
      ) : (
        // --- 2. AUTHENTICATED STACK (Separated by Role) ---
        <>
          {/* DRIVER ONLY SCREENS */}
          {userRole === 'driver' && (
            <>
              <Stack.Screen
                name="Home"
                component={Home}
                options={{
                  title: 'Bus Tracker App',
                  headerRight: () => <HeaderMenu />,
                }}
              />
              <Stack.Screen
                name="Students"
                component={Students}
                options={{ title: 'Students' }}
              />
              <Stack.Screen
                name="Account"
                component={Account}
                options={{ title: 'Account Settings' }}
              />
            </>
          )}

          {/* PARENT ONLY SCREENS */}
          {userRole === 'parent' && (
            <>
              <Stack.Screen
                name="ParentHome"
                component={ParentHome}
                options={{
                  title: 'Parent Dashboard',
                  headerRight: () => <HeaderMenu />,
                }}
              />
              <Stack.Screen
                name="Notifications"
                component={Notifications}
                options={{ title: 'Notifications' }}
              />
              <Stack.Screen
                name="Profile"
                component={Profile}
                options={{ title: 'My Profile' }}
              />
            </>
          )}

          {/* ADMIN ONLY SCREEN */}
          {userRole === 'admin' && (
            <Stack.Screen
              name="Admin"
              component={Admin}
              options={{
                title: 'Admin Dashboard',
                headerRight: () => <HeaderMenu />,
              }}
            />
          )}
        </>
      )}
    </Stack.Navigator>
  );
};

export default ScreenMenu;