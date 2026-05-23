import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import FontAwesome5 from 'react-native-vector-icons/FontAwesome5';
import { useNavigation, useRoute } from '@react-navigation/native';

const FooterMenu = () => {
  const navigation = useNavigation();
  const route = useRoute();

  // Logic to highlight the active tab
  const isActive = (screen) => route.name === screen;

  return (
    <View style={styles.container}>
      
      {/* HOME / DASHBOARD */}
      <TouchableOpacity
        style={styles.tab}
        onPress={() => navigation.navigate('Home')}
      >
        <FontAwesome5
          name="home"
          size={20}
          color={isActive('Home') ? '#6A4C93' : '#999'}
        />
        <Text
          style={[
            styles.label,
            { color: isActive('Home') ? '#6A4C93' : '#999' }
          ]}
        >
          Home
        </Text>
      </TouchableOpacity>

      {/* STUDENTS LIST */}
      <TouchableOpacity
        style={styles.tab}
        onPress={() => navigation.navigate('Students')}
      >
        <FontAwesome5
          name="users"
          size={20}
          color={isActive('Students') ? '#6A4C93' : '#999'}
        />
        <Text
          style={[
            styles.label,
            { color: isActive('Students') ? '#6A4C93' : '#999' }
          ]}
        >
          Students
        </Text>
      </TouchableOpacity>

      {/* ACCOUNT / PROFILE */}
      <TouchableOpacity
        style={styles.tab}
        onPress={() => navigation.navigate('Account')}
      >
        <FontAwesome5
          name="user"
          size={20}
          color={isActive('Account') ? '#6A4C93' : '#999'}
        />
        <Text
          style={[
            styles.label,
            { color: isActive('Account') ? '#6A4C93' : '#999' }
          ]}
        >
          Account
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
    backgroundColor: '#FFF', // Matching parent app's clean white
    position: 'absolute',
    bottom: 0,
    width: '100%',
    elevation: 10, // Shadow for Android
    shadowColor: '#000', // Shadow for iOS
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
  },
  tab: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1, // Ensures equal spacing
  },
  label: {
    fontSize: 11,
    marginTop: 4,
    fontWeight: '600',
  },
});

export default FooterMenu;