import React, { useState, useRef, useContext, useEffect, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  StatusBar, 
  Alert, 
  ActivityIndicator, 
  Modal, 
  ScrollView, 
  RefreshControl 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons, Ionicons, FontAwesome5 } from '@expo/vector-icons';
import * as Location from 'expo-location';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { ref, update } from 'firebase/database';
import { db } from '../firebase/config';
import { AuthContext } from '../context/authContext'; 
import FooterMenu from '../components/Menus/FooterMenu';

const BUS_STOPS = [
  { id: 1, name: "Start Station", latitude: -1.20288, longitude: 36.77058 },
  { id: 2, name: "Midway Point", latitude: -1.20592, longitude: 36.77521 },
  { id: 3, name: "Pickup Stop", latitude: -1.20720, longitude: 36.77590 },
  { id: 4, name: "Final Destination", latitude: -1.20850, longitude: 36.77650 },
];

const Home = () => {
  const [state] = useContext(AuthContext);
  const firstName = state?.user?.name ? state?.user?.name.split(' ')[0] : 'Driver';
  const driverId = state?.user?._id;
  const busNumber = state?.user?.busNumber || "001"; 

  const [onTrip, setOnTrip] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);
  const [location, setLocation] = useState(null);
  const [heading, setHeading] = useState(0);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [routePath, setRoutePath] = useState([]); 
  const [loadingRoute, setLoadingRoute] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  const [emergencyModal, setEmergencyModal] = useState(false);
  const [activeDelay, setActiveDelay] = useState(null); 

  const locationSubscription = useRef(null);
  const simulationInterval = useRef(null);
  const mapRef = useRef(null);
  const simulationIndex = useRef(0);

  const progress = routePath.length > 0 ? (simulationIndex.current / (routePath.length - 1)) * 100 : 0;
  const isFinished = progress >= 100;

  const sendEmergencyAlert = async (type, reason) => {
    try {
      // FIX 1: Stop bus movement for BOTH breakdown and traffic
      if (isSimulating) {
        clearInterval(simulationInterval.current);
        setIsSimulating(false);
      }

      // stop live GPS tracking too
      if (locationSubscription.current) {
        locationSubscription.current.remove();
      }

      await update(ref(db, `drivers/${driverId}`), {
        status: 'DELAYED',
        delayType: type,
        delayReason: reason,
        lastUpdated: Date.now(),
      });

      setActiveDelay(type);
      setEmergencyModal(false);

      Alert.alert(
        "Alert Sent",
        `Parents notified. Bus movement paused due to ${type === 'BREAKDOWN' ? 'breakdown' : 'traffic delay'}.`
      );
    } catch (e) {
      console.error(e);
      Alert.alert("Error", "Could not send alert.");
    }
  };

  const clearDelay = async () => {
    try {
      await update(ref(db, `drivers/${driverId}`), {
        status: onTrip ? 'ON_ROUTE' : 'IDLE',
        delayType: null,
        delayReason: null,
        lastUpdated: Date.now(),
      });

      setActiveDelay(null);

      // resume simulation only if trip is active
      if (onTrip && !isSimulating) {
        toggleSimulation();
      }

      Alert.alert("Back on Track", "Trip resumed.");
    } catch (e) {
      console.error(e);
    }
  };

  const fetchRoadPath = async () => {
    setLoadingRoute(true);
    const coordsString = BUS_STOPS.map(s => `${s.longitude},${s.latitude}`).join(';');
    const url = `https://router.project-osrm.org/route/v1/driving/${coordsString}?overview=full&geometries=geojson`;

    try {
      const response = await fetch(url);
      const data = await response.json();
      if (data.routes && data.routes.length > 0) {
        const points = data.routes[0].geometry.coordinates.map(coord => ({
          latitude: coord[1],
          longitude: coord[0],
        }));
        setRoutePath(points);
        update(ref(db, `drivers/${driverId}`), {
          latitude: points[0].latitude,
          longitude: points[0].longitude,
          status: 'IDLE',
          busNumber,
          driverName: state?.user?.name || "Driver",
          lastUpdated: Date.now(),
        });
      }
    } catch (error) {
      console.error("OSRM Error:", error);
    } finally {
      setLoadingRoute(false);
      setRefreshing(false);
    }
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchRoadPath();
  }, []);

  useEffect(() => { fetchRoadPath(); }, []);

  const handleZoom = (type) => {
    mapRef.current?.getCamera().then((cam) => {
      const newZoom = type === 'in' ? cam.zoom + 1 : cam.zoom - 1;
      mapRef.current?.animateCamera({ zoom: newZoom }, { duration: 400 });
    });
  };

  const recenterMap = () => {
    if (location) {
      mapRef.current?.animateToRegion({ ...location, latitudeDelta: 0.005, longitudeDelta: 0.005 }, 1000);
    }
  };

  const handleLocationUpdate = async (coords) => {
    const { latitude, longitude } = coords;

    if (location) {
      setHeading(calculateHeading(location, coords));
    }

    setLocation(coords);
    setLastUpdated(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));

    try {
      await update(ref(db, `drivers/${driverId}`), {
        latitude,
        longitude,
        heading: heading || 0,
        status: activeDelay ? 'DELAYED' : 'ON_ROUTE',
        lastUpdated: Date.now(),
      });
    } catch (e) {
      console.error(e);
    }

    mapRef.current?.animateToRegion({
      latitude,
      longitude,
      latitudeDelta: 0.005,
      longitudeDelta: 0.005
    }, 2000);
  };

  const calculateHeading = (start, end) => {
    if (!start || !end) return 0;
    const lat1 = (start.latitude * Math.PI) / 180;
    const lng1 = (start.longitude * Math.PI) / 180;
    const lat2 = (end.latitude * Math.PI) / 180;
    const lng2 = (end.longitude * Math.PI) / 180;
    const y = Math.sin(lng2 - lng1) * Math.cos(lat2);
    const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(lng2 - lng1);
    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  };

  const isNearStop = (currentCoords) => {
  return BUS_STOPS.some(stop => {
    const latDiff = Math.abs(stop.latitude - currentCoords.latitude);
    const lngDiff = Math.abs(stop.longitude - currentCoords.longitude);

    return latDiff < 0.00015 && lngDiff < 0.00015;
  });
};

const toggleSimulation = () => {
  if (isSimulating) {
    clearInterval(simulationInterval.current);
    setIsSimulating(false);
  } else {
    if (routePath.length === 0) {
      return Alert.alert("Wait", "Route loading...");
    }

    setIsSimulating(true);
    setOnTrip(true);

    const moveBus = () => {
      if (simulationIndex.current < routePath.length) {
        const currentPoint = routePath[simulationIndex.current];

        handleLocationUpdate(currentPoint);
        simulationIndex.current++;

        // CHECK IF BUS REACHED A STOP
        if (isNearStop(currentPoint)) {
          clearInterval(simulationInterval.current);
          setIsSimulating(false);

          // STOP FOR 5 SECONDS
          setTimeout(() => {
            if (!activeDelay) {
              setIsSimulating(true);
              simulationInterval.current = setInterval(moveBus, 3500);
            }
          }, 6000);
        }
      } else {
        finishTrip();
      }
    };

    simulationInterval.current = setInterval(moveBus, 3500);
  }
};

  const startTrip = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      return Alert.alert('Permission Denied', 'GPS required.');
    }

    setOnTrip(true);

    locationSubscription.current = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.High,
        timeInterval: 6000,
        distanceInterval: 5
      },
      (loc) => handleLocationUpdate(loc.coords)
    );
  };

  const finishTrip = async () => {
    await update(ref(db, `drivers/${driverId}`), {
      status: 'ARRIVED',
      lastUpdated: Date.now()
    });

    setTimeout(() => {
      stopTrip();
      Alert.alert("Destination Reached", "You have arrived at the final stop.");
    }, 3000);
  };

  const stopTrip = () => {
    locationSubscription.current?.remove();

    if (simulationInterval.current) {
      clearInterval(simulationInterval.current);
    }

    update(ref(db, `drivers/${driverId}`), {
      status: 'IDLE',
      lastUpdated: Date.now()
    });

    setOnTrip(false);
    setIsSimulating(false);
    simulationIndex.current = 0;
    setActiveDelay(null);
  };

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
      <StatusBar barStyle="dark-content" />
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#6A4C93']} />}>
        
        <Modal visible={emergencyModal} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={styles.emergencyCard}>
              <MaterialCommunityIcons name="alert-circle" size={50} color="#FF7675" />
              <Text style={styles.emergencyTitle}>Report Delay</Text>

              <TouchableOpacity
                style={[styles.emergencyBtn, { backgroundColor: '#FF7675' }]}
                onPress={() => sendEmergencyAlert('BREAKDOWN', 'Mechanical breakdown.')}
              >
                <Text style={styles.emergencyBtnText}>Bus Breakdown</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.emergencyBtn, { backgroundColor: '#FDCB6E' }]}
                onPress={() => sendEmergencyAlert('TRAFFIC', 'Heavy traffic.')}
              >
                <Text style={styles.emergencyBtnText}>Heavy Traffic</Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={() => setEmergencyModal(false)} style={styles.closeBtn}>
                <Text style={styles.closeBtnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>👋 Hello, {firstName}</Text>
            <Text style={styles.subGreeting}>
              Bus {busNumber} • <Text style={{color: onTrip ? '#28A745' : '#6A4C93', fontWeight: '800'}}>{onTrip ? 'Active' : 'Standby'}</Text>
            </Text>
          </View>

          <View style={{flexDirection: 'row'}}>
            <TouchableOpacity onPress={toggleSimulation} style={styles.debugIcon}>
              <FontAwesome5 name="bus-alt" size={18} color={isSimulating ? "#FF7675" : "#6A4C93"} />
            </TouchableOpacity>

            <TouchableOpacity onPress={() => setEmergencyModal(true)} style={[styles.debugIcon, {marginLeft: 10, backgroundColor: '#FFF5F5'}]}>
              <MaterialCommunityIcons name="alert-octagon" size={22} color="#FF7675" />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.content}>
          <View style={styles.progressContainer}>
            <View style={styles.progressHeader}>
              <Text style={styles.progressLabel}>Trip Progress</Text>
              <Text style={[styles.progressValue, isFinished && {color: '#28A745'}]}>
                {Math.round(progress)}%
              </Text>
            </View>

            <View style={styles.progressBarBackground}>
              <View style={[styles.progressBarFill, { width: `${progress}%` }, isFinished && {backgroundColor: '#28A745'}]} />
            </View>
          </View>

          <View style={styles.mapCard}>
            {loadingRoute ? (
              <ActivityIndicator color="#6A4C93" size="large" style={{marginTop: 140}} />
            ) : (
              <View style={{flex: 1}}>
                <MapView
                  ref={mapRef}
                  style={styles.map}
                  provider={PROVIDER_GOOGLE}
                  initialRegion={{
                    latitude: BUS_STOPS[0].latitude,
                    longitude: BUS_STOPS[0].longitude,
                    latitudeDelta: 0.01,
                    longitudeDelta: 0.01
                  }}
                >
                  <Polyline coordinates={routePath} strokeColor="#6A4C93" strokeWidth={4} />

                  {BUS_STOPS.map(stop => (
                    <Marker
                      key={stop.id}
                      coordinate={{
                        latitude: stop.latitude,
                        longitude: stop.longitude
                      }}
                    >
                      <Ionicons name="location" size={24} color="#E74C3C" />
                    </Marker>
                  ))}

                  {location && (
                    <Marker coordinate={location} rotation={heading} anchor={{ x: 0.5, y: 0.5 }} flat={true}>
                      {/* FIX 2: Bus becomes RED during delay */}
                      <View style={[
                        styles.busMarker,
                        activeDelay && { backgroundColor: '#FF0000' }
                      ]}>
                        <FontAwesome5 name="bus-alt" size={18} color="#FFF" />
                      </View>
                    </Marker>
                  )}
                </MapView>

                {activeDelay && (
                  <View style={styles.floatingAlert}>
                    <View style={styles.alertIconRow}>
                      <MaterialCommunityIcons
                        name={activeDelay === 'BREAKDOWN' ? "wrench-outline" : "car-multiple"}
                        size={20}
                        color="#FFF"
                      />
                      <Text style={styles.alertText}>
                        {activeDelay === 'BREAKDOWN'
                          ? 'BUS STOPPED: BREAKDOWN'
                          : 'HEAVY TRAFFIC DELAY'}
                      </Text>
                    </View>

                    <TouchableOpacity style={styles.clearMiniBtn} onPress={clearDelay}>
                      <Text style={styles.clearBtnText}>RESUME</Text>
                    </TouchableOpacity>
                  </View>
                )}

                <View style={styles.mapControlsLeft}>
                  <TouchableOpacity style={styles.miniBtn} onPress={() => handleZoom('in')}>
                    <Ionicons name="add" size={20} color="#6A4C93" />
                  </TouchableOpacity>

                  <TouchableOpacity style={[styles.miniBtn, {marginTop: 8}]} onPress={() => handleZoom('out')}>
                    <Ionicons name="remove" size={20} color="#6A4C93" />
                  </TouchableOpacity>

                  <TouchableOpacity style={[styles.miniBtn, {marginTop: 8}]} onPress={recenterMap}>
                    <MaterialCommunityIcons name="crosshairs-gps" size={20} color="#6A4C93" />
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>

          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <MaterialCommunityIcons name="clock-outline" size={20} color="#6A4C93" />
              <Text style={styles.statLabel}>Last Sync</Text>
              <Text style={styles.statValue}>{lastUpdated || '--:--'}</Text>
            </View>

            <View style={styles.statBox}>
              <MaterialCommunityIcons name="map-marker-path" size={20} color="#6A4C93" />
              <Text style={styles.statLabel}>Trip Status</Text>
              <Text style={[styles.statValue, {color: activeDelay ? '#FF7675' : isFinished ? '#28A745' : '#1A1A1A'}]}>
                {activeDelay ? 'Delayed' : isFinished ? 'Arrived' : onTrip ? 'On Route' : 'Idle'}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            activeOpacity={0.8}
            style={[styles.mainBtn, onTrip ? styles.stopBtn : styles.startBtn]}
            onPress={onTrip ? stopTrip : startTrip}
          >
            <MaterialCommunityIcons name={onTrip ? "stop-circle" : "play-circle"} size={28} color="#FFF" />
            <Text style={styles.mainBtnText}>{onTrip ? 'FINISH ROUTE' : 'START TRIP'}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
      <FooterMenu />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 25, paddingTop: 15, paddingBottom: 10 },
  greeting: { fontSize: 22, fontWeight: '900', color: '#1A1A1A', letterSpacing: -0.5 },
  subGreeting: { fontSize: 13, color: '#7F8C8D', marginTop: 2 },
  debugIcon: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFF', borderRadius: 14, elevation: 2 },
  content: { flex: 1, alignItems: 'center', paddingHorizontal: 20 },
  progressContainer: { width: '100%', marginBottom: 15 },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 },
  progressLabel: { fontSize: 12, fontWeight: '700', color: '#636E72' },
  progressValue: { fontSize: 12, fontWeight: '800', color: '#6A4C93' },
  progressBarBackground: { height: 8, backgroundColor: '#E1E1E1', borderRadius: 4, overflow: 'hidden' },
  progressBarFill: { height: '100%', backgroundColor: '#6A4C93' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  emergencyCard: { width: '85%', backgroundColor: '#FFF', padding: 25, borderRadius: 30, alignItems: 'center' },
  emergencyTitle: { fontSize: 22, fontWeight: '800', marginTop: 15, marginBottom:15 },
  emergencyBtn: { width: '100%', padding: 15, borderRadius: 15, marginBottom: 10, alignItems: 'center' },
  emergencyBtnText: { color: '#FFF', fontWeight: 'bold' },
  closeBtn: { marginTop: 10 },
  closeBtnText: { color: '#636E72' },
  mapCard: { width: '100%', height: 320, borderRadius: 30, overflow: 'hidden', backgroundColor: '#FFF', elevation: 8, marginBottom: 20 },
  map: { width: '100%', height: '100%' },
  floatingAlert: { position: 'absolute', top: 20, left: '5%', right: '5%', backgroundColor: '#FF7675', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 15, paddingVertical: 12, borderRadius: 20, elevation: 10 },
  alertIconRow: { flexDirection: 'row', alignItems: 'center' },
  alertText: { color: '#FFF', fontSize: 11, fontWeight: '900', marginLeft: 8 },
  clearMiniBtn: { backgroundColor: '#FFF', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  clearBtnText: { color: '#FF7675', fontSize: 10, fontWeight: '900' },
  mapControlsLeft: { position: 'absolute', bottom: 15, left: 15 },
  miniBtn: { backgroundColor: '#FFF', width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center', elevation: 4 },
  busMarker: { backgroundColor: '#6A4C93', padding: 8, borderRadius: 20, borderWidth: 2, borderColor: '#FFF', elevation: 5 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', width: '100%', marginBottom: 25 },
  statBox: { backgroundColor: '#FFF', width: '48%', padding: 18, borderRadius: 20, alignItems: 'center', elevation: 2 },
  statLabel: { fontSize: 11, color: '#636E72', marginTop: 5 },
  statValue: { fontSize: 14, fontWeight: '700', color: '#1A1A1A' },
  mainBtn: { flexDirection: 'row', width: '100%', height: 65, borderRadius: 20, justifyContent: 'center', alignItems: 'center', elevation: 4, marginBottom: 80 },
  startBtn: { backgroundColor: '#6A4C93' },
  stopBtn: { backgroundColor: '#FF7675' },
  mainBtnText: { color: '#FFF', fontSize: 16, fontWeight: '800', marginLeft: 10 },
});

export default Home;