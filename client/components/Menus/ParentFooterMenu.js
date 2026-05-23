import React from 'react';
import { View, TouchableOpacity, StyleSheet, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';

const ParentFooterMenu = () => {
  const navigation = useNavigation();
  const route = useRoute();

  const isActive = (screen) => route.name === screen;

  return (
    <View style={styles.container}>
      
      {/* HOME */}
      <TouchableOpacity
        style={styles.tab}
        onPress={() => navigation.navigate('ParentHome')}
      >
        <Ionicons
          name="home"
          size={24}
          color={isActive('ParentHome') ? '#6A4C93' : '#999'}
        />
        <Text
          style={[
            styles.label,
            { color: isActive('ParentHome') ? '#6A4C93' : '#999' }
          ]}
        >
          Home
        </Text>
      </TouchableOpacity>

      {/* NOTIFICATIONS */}
      <TouchableOpacity
        style={styles.tab}
        onPress={() => navigation.navigate('Notifications')}
      >
        <Ionicons
          name="notifications"
          size={24}
          color={isActive('Notifications') ? '#6A4C93' : '#999'}
        />
        <Text
          style={[
            styles.label,
            { color: isActive('Notifications') ? '#6A4C93' : '#999' }
          ]}
        >
          Alerts
        </Text>
      </TouchableOpacity>

      {/* PROFILE */}
      <TouchableOpacity
        style={styles.tab}
        onPress={() => navigation.navigate('Profile')}
      >
        <Ionicons
          name="person"
          size={24}
          color={isActive('Profile') ? '#6A4C93' : '#999'}
        />
        <Text
          style={[
            styles.label,
            { color: isActive('Profile') ? '#6A4C93' : '#999' }
          ]}
        >
          Profile
        </Text>
      </TouchableOpacity>

    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderColor: '#EEE',
    backgroundColor: '#FFF',
  },
  tab: {
    alignItems: 'center',
  },
  label: {
    fontSize: 11,
    marginTop: 4,
    fontWeight: '500',
  },
});

export default ParentFooterMenu;
