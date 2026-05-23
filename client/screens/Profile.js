import React, { useContext, useState, useEffect } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, ScrollView, Alert, ActivityIndicator, Linking } from 'react-native';
import { AuthContext } from '../context/authContext';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ParentFooterMenu from '../components/Menus/ParentFooterMenu';
import axios from 'axios';

const Profile = ({ navigation }) => {
  const [state, setState] = useContext(AuthContext);
  const [childData, setChildData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProfileData = async () => {
      try {
        const { data } = await axios.get('/students'); 
        const myChild = data.find(s => s.parentId === state?.user?._id || s.parentId?._id === state?.user?._id);
        
        if (myChild) {
          setChildData(myChild);
        }
      } catch (error) {
        console.error("Profile Fetch Error:", error);
      } finally {
        setLoading(false);
      }
    };

    if (state?.user?._id) fetchProfileData();
  }, [state?.user?._id]);

  const handleLogout = async () => {
    setState({ token: '', user: null });
    await AsyncStorage.removeItem('@auth');
    Alert.alert("Logged Out", "You have been logged out successfully.");
  };

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#6A4C93" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
        
        {/* PROFILE HEADER (Parent Details) */}
        {/* We removed paddingTop and relied on the Navigation Header for spacing */}
        <View style={styles.profileHeader}>
          <View style={styles.imageWrapper}>
            <Image 
              source={{ uri: 'https://randomuser.me/api/portraits/women/12.jpg' }} 
              style={styles.profileImage} 
            />
          </View>
          <Text style={styles.userName}>{state?.user?.name}</Text>
          <Text style={styles.userEmail}>{state?.user?.email}</Text>
          <Text style={styles.userPhone}>0111958432</Text>
        </View>

        {/* STUDENT SECTION */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Child's Information</Text>
          <ProfileItem 
            icon="person-outline" 
            label="Student Name" 
            value={childData?.name || "Loading..."} 
          />
          <ProfileItem 
            icon="school-outline" 
            label="Grade" 
            value={childData?.grade || "Not Specified"} 
          />
          <ProfileItem 
            icon="location-outline" 
            label="Drop-off Point" 
            value={childData?.address || childData?.dropOffLocation?.name || "Ruaka Police Post"} 
          />
        </View>

        {/* DRIVER SECTION */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Assigned Bus Details</Text>
          
          <ProfileItem 
            icon="bus-outline" 
            label="Driver Name" 
            value={childData?.assignedDriverId?.name || "Assigning Driver..."} 
          />

          <ProfileItem 
            icon="card-outline" 
            label="Bus Number Plate" 
            value={childData?.assignedDriverId?.licensePlate || "KBP 123X"} 
          />

          <TouchableOpacity 
            onPress={() => {
              const phone = childData?.assignedDriverId?.phone || "0720831455";
              Linking.openURL(`tel:${phone}`);
            }}
          >
            <ProfileItem 
              icon="call-outline" 
              label="Driver Contact" 
              value={childData?.assignedDriverId?.phone || "0720831455"} 
            />
          </TouchableOpacity>
        </View>

        {/* SETTINGS */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account</Text>
          <TouchableOpacity style={styles.menuItem} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={22} color="#E74C3C" />
            <Text style={[styles.menuText, { color: '#E74C3C' }]}>Log Out</Text>
          </TouchableOpacity>
        </View>

      </ScrollView>
      
      <ParentFooterMenu />
    </View>
  );
};

const ProfileItem = ({ icon, label, value }) => (
  <View style={styles.menuItem}>
    <Ionicons name={icon} size={22} color="#6A4C93" />
    <View style={{ flex: 1, marginLeft: 15 }}>
      <Text style={styles.itemLabel}>{label}</Text>
      <Text style={styles.itemValue}>{value}</Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#F8F9FA' 
  },
  loader: { 
    flex: 1, 
    justifyContent: 'center', 
    alignItems: 'center' 
  },
  profileHeader: { 
    alignItems: 'center',
    paddingTop: 0, // Removed top padding
    paddingBottom: 25, 
    backgroundColor: '#FFF', 
    borderBottomLeftRadius: 25, 
    borderBottomRightRadius: 25, 
    elevation: 1 
  },
  imageWrapper: { 
    position: 'relative',
    marginTop: 10 // Small margin to keep the photo from touching the top bar line
  },
  profileImage: { width: 100, height: 100, borderRadius: 50, borderWidth: 3, borderColor: '#F3E5F5' },
  userName: { fontSize: 22, fontWeight: 'bold', marginTop: 15, color: '#2D3436' },
  userEmail: { fontSize: 14, color: '#636E72', marginTop: 2 },
  userPhone: { fontSize: 14, color: '#636E72', marginTop: 2, fontWeight: '500' },
  section: { marginTop: 20, paddingHorizontal: 20 },
  sectionTitle: { fontSize: 13, fontWeight: 'bold', color: '#6A4C93', marginBottom: 10, marginLeft: 5, textTransform: 'uppercase' },
  menuItem: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: '#FFF', 
    padding: 15, 
    borderRadius: 20, 
    marginBottom: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05
  },
  menuText: { flex: 1, marginLeft: 15, fontSize: 15, fontWeight: '500' },
  itemLabel: { fontSize: 11, color: '#999' },
  itemValue: { fontSize: 14, fontWeight: 'bold', color: '#2D3436' }
});

export default Profile;