import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import FontAwesome5 from 'react-native-vector-icons/FontAwesome5';

import Home from '../../screens/Home';
import Students from '../../screens/Students';
import Account from '../../screens/Account';

const Tab = createBottomTabNavigator();

const DriverTabs = () => {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#6A4C93',
        tabBarStyle: { backgroundColor: '#FDEFF9' },
      }}
    >
      <Tab.Screen
        name="Trip"
        component={Home}
        options={{
          tabBarIcon: ({ color }) => (
            <FontAwesome5 name="bus" color={color} size={18} />
          ),
        }}
      />

      <Tab.Screen
        name="Students"
        component={Students}
        options={{
          tabBarIcon: ({ color }) => (
            <FontAwesome5 name="map-marker-alt" color={color} size={18} />
          ),
        }}
      />

      <Tab.Screen
        name="Account"
        component={Account}
        options={{
          tabBarIcon: ({ color }) => (
            <FontAwesome5 name="user" color={color} size={18} />
          ),
        }}
      />
    </Tab.Navigator>
  );
};

export default DriverTabs;
