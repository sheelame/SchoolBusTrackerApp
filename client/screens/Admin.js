import React, { useEffect, useState, useCallback, useRef } from 'react';
import { 
  View, Text, StyleSheet, ActivityIndicator, 
  TouchableOpacity, ScrollView, RefreshControl 
} from 'react-native';
import { Ionicons, FontAwesome5, MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { ref, onValue } from 'firebase/database';
import { db } from '../firebase/config';
import { getAdminStats, getAllUsers, getAllStudents } from '../api/admin';

const BUS_STOPS = [
  { id: 1, name: "Start", latitude: -1.20288, longitude: 36.77058 },
  { id: 2, name: "Mid", latitude: -1.20592, longitude: 36.77521 },
  { id: 3, name: "Pickup", latitude: -1.20720, longitude: 36.77590 },
  { id: 4, name: "End", latitude: -1.20850, longitude: 36.77650 },
];

const AdminDashboard = () => {
  const [stats, setStats] = useState({ users: 0, students: 0, notifications: 0, absentees: 0 });
  const [users, setUsers] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeSection, setActiveSection] = useState(null);

  const [routePath, setRoutePath] = useState([]);
  const [driverLocation, setDriverLocation] = useState(null);
  const [busStatus, setBusStatus] = useState('IDLE');
  const mapRef = useRef(null);

  const fetchRoadPath = async () => {
    const coordsString = BUS_STOPS.map(s => `${s.longitude},${s.latitude}`).join(';');
    const url = `https://router.project-osrm.org/route/v1/driving/${coordsString}?overview=full&geometries=geojson`;
    try {
      const response = await fetch(url);
      const data = await response.json();
      if (data.routes?.[0]) {
        setRoutePath(data.routes[0].geometry.coordinates.map(c => ({ latitude: c[1], longitude: c[0] })));
      }
    } catch (e) { console.error(e); }
  };

  const fetchData = async () => {
    try {
      const [statsData, usersData, studentsData] = await Promise.all([
        getAdminStats(), getAllUsers(), getAllStudents()
      ]);
      
      if (studentsData.success) {
        setStudents(studentsData.students);
        // LOGIC: Count students marked 'Absent' by parents
        const absentCount = studentsData.students.filter(s => s.status?.toLowerCase() === 'absent').length;
        
        if (statsData.success) {
          setStats({
            ...statsData.stats,
            absentees: absentCount
          });
        }
      }
      if (usersData.success) setUsers(usersData.users);
    } catch (e) { console.error(e); } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
    fetchRoadPath();
    const unsubscribe = onValue(ref(db, `drivers/`), (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const firstBus = Object.values(data)[0];
        setDriverLocation({ latitude: firstBus.latitude, longitude: firstBus.longitude });
        setBusStatus(firstBus.status || 'IDLE');
      }
    });
    return () => unsubscribe();
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchData();
    fetchRoadPath();
  }, []);

  const StatCard = ({ title, value, icon, color, sectionKey }) => (
    <TouchableOpacity 
      activeOpacity={0.8}
      style={[styles.statCard, activeSection === sectionKey && { borderColor: color, borderWidth: 2, elevation: 5 }]}
      onPress={() => setActiveSection(activeSection === sectionKey ? null : sectionKey)}
    >
      <View style={[styles.iconCircle, { backgroundColor: color + '15' }]}>
        <Ionicons name={icon} size={18} color={color} />
      </View>
      <View style={styles.statContent}>
        <Text style={styles.statValue}>{value}</Text>
        <Text style={styles.statLabel}>{title}</Text>
      </View>
    </TouchableOpacity>
  );

  if (loading) return <View style={styles.loader}><ActivityIndicator size="large" color="#6A4C93" /></View>;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Admin Panel</Text>
          <View style={styles.liveBadge}><View style={styles.pulseDot} /><Text style={styles.liveText}>LIVE</Text></View>
        </View>

        <View style={styles.mapCard}>
          <MapView ref={mapRef} style={styles.map} provider={PROVIDER_GOOGLE} initialRegion={{ latitude: -1.20288, longitude: 36.77058, latitudeDelta: 0.01, longitudeDelta: 0.01 }}>
            {routePath.length > 0 && <Polyline coordinates={routePath} strokeColor="#6A4C93" strokeWidth={3} />}
            {BUS_STOPS.map(s => <Marker key={s.id} coordinate={s}><Ionicons name="location" size={16} color="#FF7675" /></Marker>)}
            {driverLocation && (
              <Marker coordinate={driverLocation}>
                <View style={[styles.busMarker, busStatus === 'DELAYED' && { backgroundColor: '#FF4757' }]}><FontAwesome5 name="bus-alt" size={12} color="#FFF" /></View>
              </Marker>
            )}
          </MapView>
        </View>

        {/* --- 5 CARDS GRID --- */}
        <View style={styles.statsGrid}>
          <StatCard title="Users" value={stats.users} icon="people" color="#6A4C93" sectionKey="users" />
          <StatCard title="Students" value={stats.students} icon="school" color="#28A745" sectionKey="students" />
          <StatCard title="Alerts" value={stats.notifications} icon="notifications" color="#FF4757" sectionKey="alerts" />
          <StatCard title="Buses" value="1" icon="bus" color="#A29BFE" sectionKey="buses" />
          <StatCard title="Absentees" value={stats.absentees} icon="person-remove" color="#F39C12" sectionKey="absentees" />
        </View>

        {/* --- DYNAMIC SECTIONS --- */}

        {/* 1. USERS LIST */}
        {activeSection === 'users' && (
          <View style={styles.listWrapper}>
            <Text style={styles.listTitle}>Management Users</Text>
            {users.map(u => (
              <View key={u._id} style={styles.listRow}>
                <View style={styles.avatar}><Text style={styles.avatarText}>{u.name.charAt(0)}</Text></View>
                <View style={{flex: 1}}><Text style={styles.nameText}>{u.name}</Text><Text style={styles.subText}>{u.role}</Text></View>
              </View>
            ))}
          </View>
        )}

        {/* 2. ALL STUDENTS LIST */}
        {activeSection === 'students' && (
          <View style={styles.listWrapper}>
            <Text style={styles.listTitle}>Enrolled Students</Text>
            {students.map(s => (
              <View key={s._id} style={styles.listRow}>
                <View style={[styles.avatar, { backgroundColor: s.status === 'Absent' ? '#F39C12' : '#28A745' }]}>
                   <Ionicons name="person" size={14} color="#FFF" />
                </View>
                <View style={{flex: 1}}>
                  <Text style={styles.nameText}>{s.name}</Text>
                  <Text style={styles.subText}>Status: <Text style={{fontWeight: 'bold'}}>{s.status || 'Active'}</Text></Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* 3. ABSENTEES LIST (Triggered by parent status) */}
        {activeSection === 'absentees' && (
          <View style={[styles.listWrapper, { borderLeftWidth: 4, borderLeftColor: '#F39C12' }]}>
            <Text style={styles.listTitle}>Parent-Marked Absences</Text>
            {students.filter(s => s.status?.toLowerCase() === 'absent').length > 0 ? (
               students.filter(s => s.status?.toLowerCase() === 'absent').map(s => (
                <View key={s._id} style={styles.listRow}>
                  <View style={[styles.avatar, { backgroundColor: '#F39C12' }]}><Ionicons name="calendar-outline" size={14} color="#FFF" /></View>
                  <View style={{flex: 1}}>
                    <Text style={styles.nameText}>{s.name}</Text>
                    <Text style={[styles.subText, {color: '#D35400'}]}>Marked Absent by Parent</Text>
                  </View>
                  <TouchableOpacity style={styles.callButton}>
                    <Ionicons name="call" size={14} color="#F39C12" />
                  </TouchableOpacity>
                </View>
              ))
            ) : <Text style={styles.emptyText}>No students reported absent today.</Text>}
          </View>
        )}

        {/* 4. ALERTS SECTION */}
        {activeSection === 'alerts' && (
          <View style={[styles.listWrapper, { borderLeftWidth: 4, borderLeftColor: '#FF4757' }]}>
            <Text style={styles.listTitle}>Live Status Alerts</Text>
            <View style={styles.listRow}>
              <MaterialCommunityIcons name="alert-octagon" size={24} color="#FF4757" style={{marginRight: 10}} />
              <View><Text style={styles.nameText}>Bus 001: {busStatus}</Text><Text style={styles.subText}>System check normal</Text></View>
            </View>
          </View>
        )}

        {/* 5. BUSES LIST */}
        {activeSection === 'buses' && (
          <View style={styles.listWrapper}>
            <Text style={styles.listTitle}>Active Fleet</Text>
            <View style={styles.listRow}>
              <View style={[styles.avatar, { backgroundColor: '#A29BFE' }]}><FontAwesome5 name="bus" size={12} color="#FFF" /></View>
              <View style={{flex: 1}}><Text style={styles.nameText}>Bus 001</Text><Text style={styles.subText}>KBA 123X • Active</Text></View>
            </View>
          </View>
        )}
        
      </ScrollView>
    </SafeAreaView>
  );
};

// ... Styles remain the same as previous version

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FD' },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { flexDirection: 'row', justifyContent: 'space-between', padding: 20, alignItems: 'center' },
  headerTitle: { fontSize: 24, fontWeight: '900', color: '#1A202C' },
  liveBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#EFFFF4', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  pulseDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#28A745', marginRight: 6 },
  liveText: { fontSize: 10, fontWeight: '900', color: '#28A745' },
  mapCard: { height: 220, marginHorizontal: 20, borderRadius: 25, overflow: 'hidden', elevation: 4, backgroundColor: '#FFF' },
  map: { width: '100%', height: '100%' },
  busMarker: { backgroundColor: '#6A4C93', padding: 6, borderRadius: 12, borderWidth: 2, borderColor: '#FFF' },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', padding: 20 },
  statCard: { backgroundColor: '#FFF', width: '48%', padding: 15, borderRadius: 20, marginBottom: 12, flexDirection: 'row', alignItems: 'center', elevation: 2, borderWidth: 1, borderColor: '#EDF2F7' },
  iconCircle: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginRight: 10 },
  statContent: { flex: 1 },
  statValue: { fontSize: 18, fontWeight: '900', color: '#1A202C' },
  statLabel: { fontSize: 9, fontWeight: '700', color: '#718096', textTransform: 'uppercase' },
  listWrapper: { marginHorizontal: 20, backgroundColor: '#FFF', borderRadius: 22, padding: 15, marginBottom: 20, elevation: 1 },
  listTitle: { fontSize: 15, fontWeight: '800', color: '#1A202C', marginBottom: 10 },
  listRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#F7FAFC' },
  avatar: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#6A4C93', justifyContent: 'center', alignItems: 'center', marginRight: 10 },
  avatarText: { color: '#FFF', fontSize: 12, fontWeight: 'bold' },
  nameText: { fontSize: 13, fontWeight: '700', color: '#2D3436' },
  subText: { fontSize: 11, color: '#718096' },
  emptyText: { textAlign: 'center', color: '#A0AEC0', padding: 20, fontSize: 12 },
  callButton: { padding: 8, backgroundColor: '#FDF2E9', borderRadius: 10 }
});

export default AdminDashboard;