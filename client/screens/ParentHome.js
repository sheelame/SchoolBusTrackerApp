import React, { useContext, useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, ScrollView, ActivityIndicator, StatusBar, Alert, Vibration, Linking } from 'react-native';
import { AuthContext } from '../context/authContext';
import { Ionicons, MaterialCommunityIcons, FontAwesome5 } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE, Circle } from 'react-native-maps';
import { ref, onValue } from 'firebase/database'; 
import { db } from '../firebase/config';
import axios from 'axios';
import ParentFooterMenu from '../components/Menus/ParentFooterMenu';

const BUS_STOPS = [
    { id: 1, name: "Start Station", latitude: -1.20288, longitude: 36.77058 },
    { id: 2, name: "Midway Point", latitude: -1.20550, longitude: 36.77500 },
    { id: 3, name: "Final Destination", latitude: -1.20850, longitude: 36.77650 },
];

const ParentHome = ({ navigation }) => {
    const [state] = useContext(AuthContext);
    const [childData, setChildData] = useState(null);
    const [busData, setBusData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [eta, setEta] = useState(null);
    const [homeLocation, setHomeLocation] = useState({ latitude: -1.20850, longitude: 36.77650 });
    const [routeCoords, setRouteCoords] = useState([]); 

    const mapRef = useRef(null);
    const hasAlertedNear = useRef(false); 
    const lastStatus = useRef(null);

    // --- NEW: SAVE NOTIFICATION TO MONGODB ---
    const saveNotification = async (title, message, type = 'emergency') => {
        try {
            await axios.post('http://10.0.2.2:8080/api/v1/notifications/create', {
                parentId: state?.user?._id,
                title,
                message,
                type
            });
            console.log("Notification archived to history");
        } catch (error) {
            console.error("Archive Error:", error);
        }
    };

    // --- ATTENDANCE LOGIC ---
    const handleToggleAttendance = async (actionType) => {
        if (!childData?._id) {
            Alert.alert("Error", "No student profile linked.");
            return;
        }

        if (actionType === 'PICKUP') {
            Alert.alert(
                "Confirm Pickup",
                `Confirm that ${childData.name} is now on board the bus?`,
                [
                    { text: "Cancel", style: "cancel" },
                    { text: "Confirm On Board", onPress: () => updateStudentStatus('picked', null) }
                ]
            );
        } else if (childData.status === 'absent') {
            Alert.alert(
                "Mark Present",
                `Set ${childData.name} back to 'Waiting' status?`,
                [{ text: "Confirm", onPress: () => updateStudentStatus('present', null) }]
            );
        } else {
            Alert.alert(
                "Mark Absent",
                "Select a reason for the absence:",
                [
                    { text: "Cancel", style: "cancel" },
                    { text: "Sick 🤒", onPress: () => updateStudentStatus('absent', 'Sick') },
                    { text: "Travel ✈️", onPress: () => updateStudentStatus('absent', 'Travel') },
                    { text: "Other 📝", onPress: () => updateStudentStatus('absent', 'Other') }
                ]
            );
        }
    };

    const updateStudentStatus = async (newStatus, reason) => {
        try {
            setLoading(true);
            const { data } = await axios.patch(`http://10.0.2.2:8080/api/v1/students/${childData._id}`, {
                status: newStatus,
                absenceReason: reason 
            });
            
            if (data) {
                setChildData(prev => ({ ...prev, status: newStatus }));
                const friendlyLabel = newStatus === 'picked' ? 'On Board' : newStatus;
                Alert.alert("Status Updated", `${childData.name} is now marked as ${friendlyLabel}.`);
                
                // Save this status change to notification history too
                saveNotification("Status Update", `${childData.name} is marked as ${friendlyLabel}.`, 'status');
            }
        } catch (error) {
            console.error("Status Update Error:", error);
            Alert.alert("Error", "Could not update status.");
        } finally {
            setLoading(false);
        }
    };

    // --- CALL DRIVER LOGIC ---
    const handleCallDriver = () => {
        const manualNumber = "0720831455"; 
        Vibration.vibrate(50);
        Linking.canOpenURL(`tel:${manualNumber}`)
            .then((supported) => {
                if (!supported) {
                    Alert.alert("Note", `Dialing ${manualNumber}`);
                } else {
                    return Linking.openURL(`tel:${manualNumber}`);
                }
            })
            .catch((err) => console.error('An error occurred', err));
    };

    // --- DATA FETCHING ---
    const fetchFullRoute = async () => {
        try {
            const coordsString = BUS_STOPS.map(s => `${s.longitude},${s.latitude}`).join(';');
            const url = `https://router.project-osrm.org/route/v1/driving/${coordsString}?overview=full&geometries=geojson`;
            const response = await fetch(url);
            const data = await response.json();
            if (data.routes && data.routes.length > 0) {
                const points = data.routes[0].geometry.coordinates.map(coord => ({
                    latitude: coord[1], longitude: coord[0],
                }));
                setRouteCoords(points);
            }
        } catch (error) { console.error("Routing Error:", error); }
    };

    useEffect(() => {
        fetchFullRoute();
        const fetchInitialData = async () => {
            try {
                const { data } = await axios.get('http://10.0.2.2:8080/api/v1/students');
                const myChild = data.find(s => s.parentId === state?.user?._id || s.parentId?._id === state?.user?._id);
                if (myChild) {
                    setChildData(myChild);
                    if (myChild.latitude && myChild.longitude) {
                        setHomeLocation({ 
                            latitude: parseFloat(myChild.latitude), 
                            longitude: parseFloat(myChild.longitude) 
                        });
                    }
                }
            } catch (error) { console.error("Fetch Error:", error); }
        };
        fetchInitialData();
    }, [state?.user?._id]);

    // --- FIREBASE LISTENER (LIVE UPDATES) ---
    useEffect(() => {
    const driverId = childData?.assignedDriverId?._id || childData?.assignedDriverId;
    if (!driverId) {
        const timer = setTimeout(() => setLoading(false), 2000);
        return () => clearTimeout(timer);
    }

    const busRef = ref(db, `drivers/${driverId}`);
    const unsubscribe = onValue(busRef, (snapshot) => {
        const data = snapshot.val();
        if (data && data.latitude && data.longitude) {
            setBusData(data);

            // --- DETECT EMERGENCY / DELAY ---
            if (data.status === 'DELAYED' && lastStatus.current !== 'DELAYED') {
                const title = "🚨 Route Delay Reported";
                const msg = `Reason: ${data.delayReason || 'Mechanical Breakdown.'}`;

                Vibration.vibrate([500, 200, 500]);
                Alert.alert(title, msg);

                saveNotification(title, msg, 'emergency');
            }

            // --- DETECT ARRIVAL ---
            const dist = calculateDistance(
                parseFloat(data.latitude), parseFloat(data.longitude), 
                homeLocation.latitude, homeLocation.longitude
            );
            updateETA(dist);

            if (dist <= 0.05 && lastStatus.current !== 'ARRIVED') {
                Vibration.vibrate([500, 500, 500]);
                Alert.alert("🚌 Bus has arrived", "The bus has safely reached your home.");
                saveNotification("Bus Arrived", "The bus has reached your home safely.", 'status');
                lastStatus.current = 'ARRIVED'; // prevent duplicate alerts
            }

            // Optional: Near alert
            if (dist <= 0.5 && !hasAlertedNear.current && lastStatus.current !== 'ARRIVED') {
                Vibration.vibrate([500, 500, 500]);
                Alert.alert("🚌 Bus is Near!", "The Bus is less than 500m away.");
                hasAlertedNear.current = true;
            }
            if (dist > 1.0) hasAlertedNear.current = false;

            // Save last status
            if (lastStatus.current !== 'ARRIVED') lastStatus.current = data.status;
        }
        setLoading(false);
    });

    return () => unsubscribe();
}, [childData, homeLocation]);

    const calculateDistance = (lat1, lon1, lat2, lon2) => {
        const R = 6371;
        const dLat = (lat2 - lat1) * (Math.PI / 180);
        const dLon = (lon2 - lon1) * (Math.PI / 180);
        const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
                  Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * Math.sin(dLon/2) * Math.sin(dLon/2);
        return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)); 
    };

    const updateETA = (dist) => {
        const arrival = new Date();
        arrival.setMinutes(arrival.getMinutes() + Math.round((dist / 20) * 60));
        setEta(dist < 0.05 ? "Arrived" : arrival.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    };

    const handleZoom = (type) => {
        mapRef.current?.getCamera().then((cam) => {
            const newZoom = type === 'in' ? cam.zoom + 1 : cam.zoom - 1;
            mapRef.current?.animateCamera({ zoom: newZoom }, { duration: 400 });
        });
    };

    const recenter = () => {
        const target = busData?.latitude ? busData : homeLocation;
        mapRef.current?.animateToRegion({
            latitude: parseFloat(target.latitude),
            longitude: parseFloat(target.longitude),
            latitudeDelta: 0.005, longitudeDelta: 0.005
        }, 1000);
    };

    return (
        <View style={styles.container}>
            <StatusBar translucent backgroundColor="transparent" barStyle="dark-content" />
            
            <SafeAreaView style={{ flex: 1 }} edges={['left', 'right']}>
                <ScrollView contentContainerStyle={{ paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
                    
                    {/* Header */}
                    <View style={styles.header}>
                        <View>
                            <Text style={styles.subText}>Welcome back,</Text>
                            <Text style={styles.welcomeText}>{state?.user?.name?.split(' ')[0] || 'Parent'} 👋</Text>
                        </View>
                        <TouchableOpacity style={styles.notifBtn} onPress={() => navigation.navigate('Notifications')}>
                            <Ionicons name="notifications" size={22} color="#6A4C93" />
                            {busData?.status === 'DELAYED' && <View style={styles.alertDot} />}
                        </TouchableOpacity>
                    </View>

                    {/* Student Status Card */}
                    <View style={styles.statusCard}>
                        <View style={styles.cardHeader}>
                            <View style={styles.avatarBorder}>
                                <Image source={{ uri: childData?.photo || 'https://via.placeholder.com/150' }} style={styles.childAvatar} />
                            </View>
                            <View style={styles.childInfo}>
                                <Text style={styles.childName}>{childData?.name || 'No Student Linked'}</Text>
                                <View style={styles.gradeRow}>
                                    <MaterialCommunityIcons name="school-outline" size={14} color="#6A4C93" />
                                    <Text style={styles.gradeText}>{childData?.grade || 'Grade Not Set'}</Text>
                                </View>

                                <View style={styles.statusPills}>
                                    <View style={[
                                        styles.pill, 
                                        childData?.status === 'absent' && {backgroundColor: '#FF7675'},
                                        childData?.status === 'picked' && {backgroundColor: '#28A745'}
                                    ]}>
                                        <Text style={[styles.pillText, (childData?.status === 'absent' || childData?.status === 'picked') && {color: '#FFF'}]}>
                                            {childData?.status === 'absent' ? 'ABSENT' : (childData?.status === 'picked' ? 'DROPPED' : 'ON BOARD')}
                                        </Text>
                                    </View>
                                </View>
                            </View>
                        </View>

                        <View style={styles.statsRow}>
                            <View style={styles.statItem}>
                                <Text style={styles.statLabel}>Distance</Text>
                                <Text style={styles.statValue}>
                                    {busData
                                     ? (calculateDistance(
                                         busData.latitude,
                                         busData.longitude,
                                         homeLocation.latitude,
                                         homeLocation.longitude
                                    ) <= 0.1
                                   ? "0.00"
                                   : calculateDistance(
                                     busData.latitude,
                                     busData.longitude,
                                     homeLocation.latitude,
                                     homeLocation.longitude
                                   ).toFixed(2))
                             : '--'} km
                                </Text>
                            </View>
                            <View style={styles.statItem}>
                                <Text style={styles.statLabel}>Est. Arrival</Text>
                                <Text style={[styles.statValue, {color: busData?.status === 'DELAYED' ? '#FF7675' : '#28A745'}]}>{eta || '--'}</Text>
                            </View>
                        </View>
                    </View>

                    <Text style={styles.sectionTitle}>Live Tracking</Text>

                    {/* Map Section */}
                    <View style={styles.mapContainer}>
                        <MapView 
                            ref={mapRef} 
                            style={styles.map} 
                            provider={PROVIDER_GOOGLE} 
                            initialRegion={{
                                latitude: homeLocation.latitude,
                                longitude: homeLocation.longitude,
                                latitudeDelta: 0.015,
                                longitudeDelta: 0.015
                            }}
                        >
                            <Circle
                                center={homeLocation}
                                radius={500}
                                strokeWidth={2}
                                strokeColor="rgba(106, 76, 147, 0.5)"
                                fillColor="rgba(106, 76, 147, 0.12)"
                            />
                            {routeCoords.length > 0 && (
                                <Polyline coordinates={routeCoords} strokeWidth={4} strokeColor="#6A4C93" />
                            )}
                            <Marker coordinate={homeLocation}>
                                <View style={styles.homeMarker}><Ionicons name="home" size={14} color="#FFF" /></View>
                            </Marker>
                            {busData?.latitude && (
                                <Marker coordinate={{ latitude: parseFloat(busData.latitude), longitude: parseFloat(busData.longitude) }}>
                                    <View style={[styles.busMarker, busData?.status === 'DELAYED' && {backgroundColor: '#FF7675'}]}>
                                        <FontAwesome5 name="bus-alt" size={14} color="#FFF" />
                                    </View>
                                </Marker>
                            )}
                        </MapView>

                        <View style={styles.mapControlsLeft}>
                            <TouchableOpacity style={styles.miniBtn} onPress={() => handleZoom('in')}>
                                <Ionicons name="add" size={20} color="#6A4C93" />
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.miniBtn, {marginTop: 8}]} onPress={() => handleZoom('out')}>
                                <Ionicons name="remove" size={20} color="#6A4C93" />
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.miniBtn, {marginTop: 8}]} onPress={recenter}>
                                <MaterialCommunityIcons name="crosshairs-gps" size={20} color="#6A4C93" />
                            </TouchableOpacity>
                        </View>
                    </View>

                    <Text style={styles.sectionTitle}>Quick Actions</Text>
                    <View style={styles.actionGrid}>
                        <TouchableOpacity style={styles.actionCard} onPress={handleCallDriver}>
                            <View style={[styles.actionIconCircle, {backgroundColor: '#E8F5E9'}]}>
                                <Ionicons name="call" size={22} color="#28A745" />
                            </View>
                            <Text style={styles.actionLabel}>Call Driver</Text>
                        </TouchableOpacity>

                        <TouchableOpacity 
                            style={[styles.actionCard, childData?.status === 'picked' && { opacity: 0.6 }]} 
                            onPress={() => handleToggleAttendance('ABSENCE')}
                            disabled={childData?.status === 'picked'}
                        >
                            <View style={[
                                styles.actionIconCircle, 
                                { backgroundColor: childData?.status === 'absent' ? '#E8F5E9' : '#FFF5F5' }
                            ]}>
                                <Ionicons 
                                    name={childData?.status === 'absent' ? "person-add" : "calendar-outline"} 
                                    size={22} 
                                    color={childData?.status === 'absent' ? "#28A745" : "#6A4C93"} 
                                />
                            </View>
                            <Text style={styles.actionLabel}>
                                {childData?.status === 'absent' ? 'Mark Present' : 'Mark Absent'}
                            </Text>
                        </TouchableOpacity>
                    </View>

                    {/* MARK AS ON BOARD BUTTON */}
                    {childData?.status !== 'absent' && childData?.status !== 'picked' && (
                        <TouchableOpacity 
                            style={styles.pickupButton} 
                            onPress={() => handleToggleAttendance('PICKUP')}
                        >
                            <MaterialCommunityIcons name="bus-school" size={24} color="#FFF" />
                            <Text style={styles.pickupButtonText}>Mark as Picked Up</Text>
                        </TouchableOpacity>
                    )}

                    {/* Success Message */}
                    {childData?.status === 'picked' && (
                        <View style={styles.successMessage}>
                            <Ionicons name="checkmark-circle" size={22} color="#28A745" />
                            <Text style={styles.successText}>Student is currently On Board</Text>
                        </View>
                    )}

                </ScrollView>
            </SafeAreaView>
            <ParentFooterMenu />
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8F9FD' },
    loaderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFF' },
    loaderText: { marginTop: 15, color: '#6A4C93', fontWeight: '600' },
    header: { paddingHorizontal: 25, paddingBottom: 15, paddingTop: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'transparent', elevation: 0 },
    welcomeText: { fontSize: 22, fontWeight: 'bold', color: '#2D3436' },
    subText: { fontSize: 14, color: '#6A4C93', paddingTop: 5 },
    notifBtn: { width: 42, height: 42, borderRadius: 12, backgroundColor: '#F3E5F5', justifyContent: 'center', alignItems: 'center' },
    alertDot: { position: 'absolute', top: 10, right: 10, width: 10, height: 10, borderRadius: 5, backgroundColor: '#E74C3C', borderWidth: 1, borderColor: '#FFF' },
    statusCard: { margin: 20, backgroundColor: '#FFF', borderRadius: 25, padding: 20, elevation: 8 },
    cardHeader: { flexDirection: 'row', alignItems: 'center' },
    avatarBorder: { padding: 3, borderRadius: 18, backgroundColor: '#F0EEFF' },
    childAvatar: { width: 60, height: 60, borderRadius: 15 },
    childInfo: { marginLeft: 15, flex: 1 },
    childName: { fontSize: 18, fontWeight: 'bold', color: '#2D3436' },
    gradeRow: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
    gradeText: { fontSize: 13, color: '#6A4C93', fontWeight: '600', marginLeft: 4 },
    statusPills: { flexDirection: 'row', marginTop: 8 },
    pill: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20, backgroundColor: '#F0F2F5' },
    pillText: { fontSize: 10, color: '#636E72', fontWeight: 'bold' },
    statsRow: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 18, paddingTop: 15, borderTopWidth: 1, borderColor: '#F1F2F6' },
    statItem: { alignItems: 'center' },
    statLabel: { fontSize: 11, color: '#636E72', marginBottom: 2 },
    statValue: { fontSize: 16, fontWeight: 'bold', color: '#6A4C93' },
    sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#2D3436', marginLeft: 25, marginVertical: 10 },
    mapContainer: { marginHorizontal: 20, height: 320, borderRadius: 30, overflow: 'hidden', elevation: 8, backgroundColor: '#FFF' },
    map: { width: '100%', height: '100%' },
    mapControlsLeft: { position: 'absolute', bottom: 15, left: 15 },
    miniBtn: { backgroundColor: '#FFF', width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center', elevation: 4 },
    busMarker: { backgroundColor: '#6A4C93', padding: 8, borderRadius: 20, borderWidth: 2, borderColor: '#FFF', elevation: 5 },
    homeMarker: { backgroundColor: '#3498db', padding: 8, borderRadius: 20, borderWidth: 2, borderColor: '#FFF' },
    actionGrid: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, marginBottom: 10 },
    actionCard: { flex: 0.48, backgroundColor: '#FFF', padding: 15, borderRadius: 20, flexDirection: 'row', alignItems: 'center', elevation: 3 },
    actionIconCircle: { width: 35, height: 35, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
    actionLabel: { marginLeft: 10, fontWeight: 'bold', fontSize: 13, color: '#2D3436' },
    pickupButton: {
        marginHorizontal: 20,
        backgroundColor: '#6A4C93',
        padding: 18,
        borderRadius: 20,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 4,
        marginTop: 5
    },
    pickupButtonText: {
        color: '#FFF',
        fontWeight: 'bold',
        fontSize: 16,
        marginLeft: 10
    },
    successMessage: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 15,
        backgroundColor: '#E8F5E9',
        padding: 10,
        marginHorizontal: 40,
        borderRadius: 15
    },
    successText: {
        marginLeft: 8,
        color: '#28A745',
        fontWeight: 'bold',
        fontSize: 14
    }
});

export default ParentHome;