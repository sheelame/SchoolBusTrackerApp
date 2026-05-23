import React, { useContext, useState } from 'react';
import { 
  View, Text, StyleSheet, Image, TouchableOpacity, Alert, 
  Linking, ScrollView, Modal, TextInput, ActivityIndicator 
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { AuthContext } from '../context/authContext';
import FooterMenu from '../components/Menus/FooterMenu';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

const Account = () => {
  const [state, setState] = useContext(AuthContext);
  const [modalVisible, setModalVisible] = useState(false);
  const [name, setName] = useState(state?.user?.name);
  const [loading, setLoading] = useState(false);

  const handleLogout = async () => {
    Alert.alert("Logout", "Are you sure you want to logout?", [
      { text: "Cancel", style: "cancel" },
      { text: "Yes", onPress: async () => {
          setState({ token: '', user: null });
          await AsyncStorage.removeItem('@auth');
      }}
    ]);
  };

  const handleUpdate = async () => {
    if (!name) return Alert.alert("Error", "Name cannot be empty");
    try {
      setLoading(true);
      const { data } = await axios.put('/auth/update-profile', { name });
      
      if (data?.success) {
        setState({ ...state, user: data.updatedUser });
        let localStorage = await AsyncStorage.getItem('@auth');
        let parsed = JSON.parse(localStorage);
        parsed.user = data.updatedUser;
        await AsyncStorage.setItem('@auth', JSON.stringify(parsed));
        
        setModalVisible(false);
        Alert.alert("Success", "Profile updated!");
      }
    } catch (error) {
      Alert.alert("Error", "Failed to update profile.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
      <ScrollView>
        {/* PROFILE HEADER */}
        <View style={styles.profileHeader}>
          <View style={styles.imageContainer}>
            <Image 
              source={{ uri: 'https://randomuser.me/api/portraits/men/91.jpg' }} 
              style={styles.profileImage} 
            />
            <View style={styles.verifiedBadge}>
              <Ionicons name="checkmark-sharp" size={14} color="#FFF" />
            </View>
          </View>
          
          <TouchableOpacity onPress={() => setModalVisible(true)}>
            <Text style={styles.driverName}>
              {state?.user?.name || "Samuel Kamau"} <Ionicons name="create-outline" size={14} color="#6A4C93" />
            </Text>
          </TouchableOpacity>
          
          <Text style={styles.driverRole}>{state?.user?.role?.toUpperCase() || "SENIOR DRIVER"}</Text>
        </View>

        <View style={styles.infoSection}>
          {/* PERFORMANCE STATS */}
          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>2</Text>
              <Text style={styles.statLabel}>Trips Today</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>4.9⭐</Text>
              <Text style={styles.statLabel}>Rating</Text>
            </View>
          </View>

          {/* VEHICLE DETAILS */}
          <View style={styles.infoCard}>
            <Text style={styles.sectionTitle}>Vehicle Information</Text>
            <View style={styles.infoRow}>
              <MaterialCommunityIcons name="bus" size={20} color="#6A4C93" />
              <Text style={styles.infoLabel}>Assigned Bus:</Text>
              <Text style={styles.infoValue}>KDV 123X</Text>
            </View>
            <View style={styles.infoRow}>
              <Ionicons name="card" size={20} color="#6A4C93" />
              <Text style={styles.infoLabel}>License No:</Text>
              <Text style={styles.infoValue}>DL-99887766</Text>
            </View>
          </View>

        
          <Text style={styles.sectionTitle}>Support & Support</Text>
          
          <TouchableOpacity 
            style={styles.actionItem}
            onPress={() => Linking.openURL('tel:0700000000')}
          >
            <Ionicons name="call-outline" size={22} color="#28A745" />
            <Text style={styles.actionText}>Contact School Admin</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionItem}>
            <Ionicons name="help-circle-outline" size={24} color="#6A4C93" />
            <Text style={styles.actionText}>Support & Help Center</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.actionItem, styles.logoutBtn]}
            onPress={handleLogout}
          >
            <Ionicons name="log-out-outline" size={24} color="#E74C3C" />
            <Text style={[styles.actionText, { color: '#E74C3C' }]}>Logout Account</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* UPDATE MODAL */}
      <Modal visible={modalVisible} animationType="fade" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Update Name</Text>
            <TextInput 
              style={styles.input} 
              value={name} 
              onChangeText={setName} 
              placeholder="Full Name"
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setModalVisible(false)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.updateBtn} onPress={handleUpdate}>
                {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.updateText}>Save</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <FooterMenu />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  profileHeader: {
    backgroundColor: '#FFF',
    alignItems: 'center',
    paddingVertical: 35,
    borderBottomLeftRadius: 35,
    borderBottomRightRadius: 35,
    elevation: 4,
  },
  imageContainer: { position: 'relative' },
  profileImage: { width: 100, height: 100, borderRadius: 50, marginBottom: 15, borderWidth: 2, borderColor: '#F0F0F0' },
  verifiedBadge: { 
    position: 'absolute', 
    bottom: 20, 
    right: 5, 
    backgroundColor: '#6A4C93', 
    borderRadius: 12, 
    padding: 3, 
    borderWidth: 2, 
    borderColor: '#FFF' 
  },
  driverName: { fontSize: 22, fontWeight: '800', color: '#2D3436', flexDirection: 'row', alignItems: 'center' },
  driverRole: { fontSize: 12, color: '#6A4C93', fontWeight: 'bold', marginTop: 4, letterSpacing: 1 },
  
  infoSection: { padding: 20 },
  infoCard: { backgroundColor: '#FFF', borderRadius: 20, padding: 20, marginBottom: 25, elevation: 2 },
  sectionTitle: { fontSize: 14, fontWeight: 'bold', marginBottom: 15, color: '#95A5A6', marginLeft: 5 },
  infoRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
  infoLabel: { flex: 1, marginLeft: 12, color: '#7F8C8D' },
  infoValue: { fontWeight: 'bold', color: '#2D3436' },

  statsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 25 },
  statBox: { backgroundColor: '#FFF', flex: 0.47, padding: 15, borderRadius: 20, alignItems: 'center', elevation: 2 },
  statNumber: { fontSize: 22, fontWeight: '900', color: '#6A4C93' },
  statLabel: { fontSize: 11, color: '#95A5A6', marginTop: 4 },

  actionItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', padding: 15, borderRadius: 18, marginBottom: 10, elevation: 1 },
  actionText: { flex: 1, marginLeft: 15, fontWeight: '700', fontSize: 14, color: '#2D3436' },
  logoutBtn: { marginTop: 15, borderColor: '#FFEDED', borderWidth: 1 },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { width: '85%', backgroundColor: '#FFF', borderRadius: 25, padding: 25 },
  modalTitle: { fontSize: 18, fontWeight: '800', marginBottom: 20, textAlign: 'center' },
  input: { backgroundColor: '#F0F2F5', borderRadius: 12, padding: 15, marginBottom: 20, fontSize: 16 },
  modalButtons: { flexDirection: 'row', justifyContent: 'space-between' },
  cancelBtn: { flex: 0.45, padding: 15, alignItems: 'center' },
  cancelText: { color: '#95A5A6', fontWeight: '700' },
  updateBtn: { flex: 0.45, backgroundColor: '#6A4C93', padding: 15, borderRadius: 15, alignItems: 'center' },
  updateText: { color: '#FFF', fontWeight: '800' }
});

export default Account;