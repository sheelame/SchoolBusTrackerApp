import React, { useState, useEffect, useContext, useCallback, useRef, useMemo } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  Image,
  TouchableOpacity,
  TextInput,
  Linking,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Vibration,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';
import { AuthContext } from '../context/authContext';
import FooterMenu from '../components/Menus/FooterMenu';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Swipeable } from 'react-native-gesture-handler';

const Students = () => {
  const [state] = useContext(AuthContext);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statusLoading, setStatusLoading] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('On Board');
  const [counts, setCounts] = useState({ onboard: 0, dropped: 0, absent: 0 });
  const [toastMessage, setToastMessage] = useState(null);

  const prevStatuses = useRef({});

  const manualData = {
    "Bright Nara": { location: "Ruaka Police Post", phone: "0111958432", routeOrder: 1, parentName: "Mrs Nara" },
    "Christine Wendo": { location: "Rosslyn", phone: "0722222222", routeOrder: 2, parentName: "Mrs Wendo" },
    "Sheila Otieno": { location: "Westlock Creek", phone: "0733333333", routeOrder: 3, parentName: "Mr Owy" },
    "Arthur Cole": { location: "Mirai Court", phone: "0744444444", routeOrder: 4, parentName: "Mrs Cole" },
    "Eunice Mary": { location: "Club Decimo", phone: "0766666666", routeOrder: 6, parentName: "Mrs Jay" },
    "Lamine Yamal": { location: "Ruaka Stage", phone: "0755555555", routeOrder: 5, parentName: "Mr Lamine" },
  };

  const fetchStudents = async (showLoading = false) => {
    if (showLoading) setLoading(true);
    try {
      const userId = state?.user?._id;
      const role = state?.user?.role;
      let url = `/students?${role === 'driver' ? 'assignedDriverId' : 'parentId'}=${userId}`;
      const { data } = await axios.get(url);

      let onboardCount = 0;
      let droppedCount = 0;
      let absentCount = 0;

      const mappedData = data
        .map(s => {
          const manual = manualData[s.name] || {};
          let uiStatus = 'On Board';

          if (s.status === 'absent') {
            uiStatus = 'Absent';
            absentCount++;

            if (prevStatuses.current[s._id] && prevStatuses.current[s._id] !== 'absent') {
              Vibration.vibrate([500, 200, 500]);
              Alert.alert(
                '🚨 Attendance Update',
                `${s.name} is ABSENT today.\nReason: ${s.absenceReason || 'Not specified'}`
              );
            }
          } else if (s.status === 'arrived') {
            uiStatus = 'Dropped';
            droppedCount++;
          } else {
            uiStatus = 'On Board';
            onboardCount++;
          }

          prevStatuses.current[s._id] = s.status;

          return {
            ...s,
            status: uiStatus,
            displayLocation: manual.location || s.dropOffLocation?.name || 'Location Pending',
            displayPhone: manual.phone || s.parentPhone || null,
            routeOrder: manual.routeOrder || 999,
            parentName: manual.parentName || s.parentName || 'N/A',
          };
        })
        .sort((a, b) => a.routeOrder - b.routeOrder);

      setStudents(mappedData);
      setCounts({ onboard: onboardCount, dropped: droppedCount, absent: absentCount });
    } catch (error) {
      console.error('Fetch Error:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      if (state?.user?._id) fetchStudents(false);
    }, [state?.user?._id])
  );

  useEffect(() => {
    const interval = setInterval(() => {
      if (state?.user?._id) fetchStudents(false);
    }, 30000);
    return () => clearInterval(interval);
  }, [state?.user?._id]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchStudents(false);
  }, []);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

const handleStatusUpdate = async (studentId, currentTab, studentName) => {
  const isPicking = currentTab !== 'On Board';
  const dbStatus = isPicking ? 'picked' : 'arrived';
  const newTabLabel = isPicking ? 'On Board' : 'Dropped';
  const timeNow = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  Alert.alert(
    'Confirm Update',
    `${isPicking ? 'Pick up' : 'Drop'} ${studentName}?`,
    [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Confirm',
        onPress: async () => {
          try {
            setStatusLoading(studentId);

            const payload = {
              status: dbStatus,
              ...(isPicking ? { pickedTime: timeNow } : { droppedTime: timeNow }),
            };

            const response = await axios.patch(`/students/${studentId}`, payload);

            if (response.data) {
              // 1. Update the student list locally
              const updatedStudents = students.map(s =>
                s._id === studentId
                  ? {
                      ...s,
                      status: newTabLabel,
                      ...(isPicking ? { pickedTime: timeNow } : { droppedTime: timeNow }),
                    }
                  : s
              );
              setStudents(updatedStudents);

              // 2. RECALCULATE COUNTS IMMEDIATELY
              let onboard = 0, dropped = 0, absent = 0;
              updatedStudents.forEach(s => {
                if (s.status === 'On Board') onboard++;
                else if (s.status === 'Dropped') dropped++;
                else if (s.status === 'Absent') absent++;
              });
              setCounts({ onboard, dropped, absent });

              showToast(`${studentName} marked as ${newTabLabel}`);
            }
          } catch (error) {
            Alert.alert('Error', 'Update failed.');
          } finally {
            setStatusLoading(null);
          }
        },
      },
    ]
  );
};
  // AUTO PICK LOGIC - call this from your bus tracker screen when bus reaches a stop
  const autoMarkPickedByStop = async (stopName) => {
    const nextStudent = students
      .filter(s => s.status === 'On Board' && s.displayLocation === stopName)
      .sort((a, b) => a.routeOrder - b.routeOrder)[0];

    if (!nextStudent) return;

    const timeNow = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    try {
      await axios.patch(`/students/${nextStudent._id}`, {
        status: 'picked',
        pickedTime: timeNow,
      });

      setStudents(prev =>
        prev.map(s =>
          s._id === nextStudent._id
            ? { ...s, status: 'On Board', pickedTime: timeNow }
            : s
        )
      );

      showToast(`${nextStudent.name} auto-picked at ${stopName}`);
    } catch (error) {
      console.error(error);
    }
  };

  const nextStudentToPick = useMemo(() => {
    return students
      .filter(s => s.status === 'On Board')
      .sort((a, b) => a.routeOrder - b.routeOrder)[0];
  }, [students]);

  const filteredStudents = students.filter(s => {
    const matchesSearch = s.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch && s.status === activeTab;
  });

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#6A4C93" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
      {toastMessage && (
        <View style={styles.toast}>
          <Ionicons name="checkmark-circle" size={18} color="#FFF" />
          <Text style={styles.toastText}>{toastMessage}</Text>
        </View>
      )}

      {nextStudentToPick && (
        <View style={styles.nextPickupBanner}>
          <Ionicons name="bus" size={16} color="#FFF" />
          <Text style={styles.nextPickupText}>
            Next Pickup: {nextStudentToPick.name} • {nextStudentToPick.displayLocation}
          </Text>
        </View>
      )}

      <View style={styles.header}>
        <Text style={styles.headerTitle}>Student List</Text>
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={16} color="#6A4C93" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search student..."
            placeholderTextColor="#A29BFE"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        <View style={styles.tabContainer}>
          {['On Board', 'Dropped', 'Absent'].map((tabLabel) => (
            <TouchableOpacity
              key={tabLabel}
              style={[styles.tab, activeTab === tabLabel && styles.activeTab]}
              onPress={() => setActiveTab(tabLabel)}
            >
              <Text style={[styles.tabText, activeTab === tabLabel && styles.activeTabText]}>
                {tabLabel} ({tabLabel === 'On Board' ? counts.onboard : tabLabel === 'Dropped' ? counts.dropped : counts.absent})
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

  <FlatList
  data={filteredStudents}
  keyExtractor={(item) => item._id}
  contentContainerStyle={{ paddingBottom: 100, paddingTop: 5 }}
  refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#6A4C93']} />}
  renderItem={({ item }) => (
    <View style={styles.cardContainer}>
      <Swipeable
        renderRightActions={() => (
          <View style={{ flexDirection: 'row' }}>
            <TouchableOpacity
              style={[styles.swipeBtn, { backgroundColor: '#28A745' }]}
              onPress={() => item.displayPhone && Linking.openURL(`tel:${item.displayPhone}`)}
            >
              <Ionicons name="call" size={20} color="#FFF" />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.swipeBtn, { backgroundColor: '#6A4C93' }]}
              onPress={() => handleStatusUpdate(item._id, item.status, item.name)}
            >
              <Ionicons name="checkmark" size={20} color="#FFF" />
            </TouchableOpacity>
          </View>
        )}
      >
        <View style={styles.card}>
          <Text style={styles.routeOrder}>{item.routeOrder}</Text>
          <Image source={{ uri: item.photo || 'https://via.placeholder.com/150' }} style={styles.photo} />

          <View style={styles.info}>
            <Text style={styles.name}>{item.name}</Text>
            <Text style={styles.parentText}>Parent: {item.parentName}</Text>
            <Text style={styles.gradeText}>{item.grade}</Text>

            {/* STATUS CHIP REMOVED FROM HERE */}

            {item.pickedTime && (
              <Text style={styles.timeText}>Picked: {item.pickedTime}</Text>
            )}

            {item.droppedTime && (
              <Text style={styles.timeText}>Dropped: {item.droppedTime}</Text>
            )}

            <View style={styles.locationRow}>
              <Ionicons name="location-sharp" size={12} color="#6A4C93" />
              <Text style={styles.locationText}>{item.displayLocation}</Text>
            </View>
          </View>

          {/* Only show the action button if the student isn't Absent */}
          {activeTab !== 'Absent' && (
            <TouchableOpacity
              style={styles.statusBtn}
              onPress={() => handleStatusUpdate(item._id, item.status, item.name)}
            >
              <Text style={styles.btnText}>
                {activeTab === 'On Board' ? 'MARK DROPPED' : 'MARK PICKED'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </Swipeable>
    </View>
  )}
/>
      <FooterMenu />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F0F2F5' },
  toast: { position: 'absolute', top: 50, left: 20, right: 20, backgroundColor: '#28A745', flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 10, zIndex: 999 },
  toastText: { color: '#FFF', fontWeight: '700', marginLeft: 10, fontSize: 13 },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  nextPickupBanner: { backgroundColor: '#6A4C93', padding: 10, flexDirection: 'row', alignItems: 'center' },
  nextPickupText: { color: '#FFF', marginLeft: 8, fontWeight: '700', fontSize: 12 },
  header: { backgroundColor: '#FFF', paddingHorizontal: 15, paddingVertical: 15, borderBottomLeftRadius: 25, borderBottomRightRadius: 25 },
  headerTitle: { fontSize: 18, fontWeight: '900', color: '#6A4C93', marginBottom: 15 },
  searchContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8F9FD', paddingHorizontal: 12, borderRadius: 12, height: 40, marginBottom: 12 },
  searchInput: { flex: 1, marginLeft: 8 },
  tabContainer: { flexDirection: 'row', backgroundColor: '#F1F2F6', borderRadius: 10, padding: 3 },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center' },
  activeTab: { backgroundColor: '#FFF', borderRadius: 8 },
  tabText: { fontSize: 11, fontWeight: '700' },
  activeTabText: { color: '#6A4C93' },
  cardContainer: { backgroundColor: '#FFF', marginHorizontal: 12, marginTop: 8, borderRadius: 16 },
  card: { flexDirection: 'row', alignItems: 'center', padding: 10 },
  routeOrder: { fontWeight: '900', color: '#6A4C93', marginRight: 8 },
  photo: { width: 50, height: 50, borderRadius: 12 },
  info: { flex: 1, marginLeft: 12 },
  name: { fontWeight: '800', fontSize: 15 },
  parentText: { fontSize: 10, color: '#7F8C8D', fontWeight: '600' },
  gradeText: { fontSize: 12, color: '#6A4C93', fontWeight: '700' },
  statusChip: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, marginTop: 4 },
  statusChipText: { fontSize: 10, fontWeight: '800' },
  timeText: { fontSize: 10, color: '#636E72', marginTop: 2, fontWeight: '600' },
  locationRow: { flexDirection: 'row', alignItems: 'center', marginTop: 3 },
  locationText: { fontSize: 11, marginLeft: 3 },
  statusBtn: { backgroundColor: '#6A4C93', paddingVertical: 8, paddingHorizontal: 10, borderRadius: 10 },
  btnText: { color: '#FFF', fontSize: 9, fontWeight: '900' },
  swipeBtn: { justifyContent: 'center', alignItems: 'center', width: 60, borderRadius: 10, marginVertical: 5 },
});

export default Students;
