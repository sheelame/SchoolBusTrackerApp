import React, { useState, useEffect, useContext } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, RefreshControl } from 'react-native';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { AuthContext } from '../context/authContext';
import axios from 'axios';
import ParentFooterMenu from '../components/Menus/ParentFooterMenu';

const Notifications = () => {
    const [state] = useContext(AuthContext);
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const fetchNotifications = async () => {
        try {
            const { data } = await axios.get(`http://10.0.2.2:8080/api/v1/notifications/${state?.user?._id}`);
            if (data?.success) {
                setNotifications(data.notifications);
            }
        } catch (error) {
            console.error("Error fetching notifications:", error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchNotifications();
    }, []);

    const onRefresh = () => {
        setRefreshing(true);
        fetchNotifications();
    };

    const renderItem = ({ item }) => {
        const isEmergency = item.type === 'emergency';
        const date = new Date(item.createdAt).toLocaleDateString();
        const time = new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        return (
            <View style={styles.notifCard}>
                <View style={[styles.iconCircle, { backgroundColor: isEmergency ? '#FFF5F5' : '#F0EEFF' }]}>
                    <MaterialCommunityIcons 
                        name={isEmergency ? "alert-decagram" : "bell-ring-outline"} 
                        size={24} 
                        color={isEmergency ? "#FF7675" : "#6A4C93"} 
                    />
                </View>
                <View style={styles.textContainer}>
                    <View style={styles.cardHeader}>
                        <Text style={[styles.title, isEmergency && { color: '#D63031' }]}>{item.title}</Text>
                        <Text style={styles.timeText}>{time}</Text>
                    </View>
                    <Text style={styles.message}>{item.message}</Text>
                    <Text style={styles.dateText}>{date}</Text>
                </View>
            </View>
        );
    };

    return (
        <View style={styles.container}>
            {/* Header is now handled by the Navigator, so we go straight to the list */}
            {loading ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color="#6A4C93" />
                </View>
            ) : (
                <FlatList
                    data={notifications}
                    keyExtractor={(item) => item._id}
                    renderItem={renderItem}
                    contentContainerStyle={styles.listContent}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
                    }
                    ListEmptyComponent={
                        <View style={styles.emptyContainer}>
                            <Ionicons name="notifications-off-outline" size={60} color="#D1D8E0" />
                            <Text style={styles.emptyText}>No notification history yet.</Text>
                        </View>
                    }
                />
            )}
            <ParentFooterMenu />
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8F9FD' },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    listContent: { 
        paddingHorizontal: 20, 
        paddingTop: 20, // Give some space below the system header
        paddingBottom: 100 
    },
    notifCard: {
        flexDirection: 'row',
        backgroundColor: '#FFF',
        borderRadius: 20,
        padding: 15,
        marginBottom: 15,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 3,
    },
    iconCircle: {
        width: 50,
        height: 50,
        borderRadius: 15,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 15
    },
    textContainer: { flex: 1 },
    cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
    title: { fontSize: 15, fontWeight: 'bold', color: '#2D3436', marginBottom: 4, flex: 1, marginRight: 5 },
    timeText: { fontSize: 11, color: '#636E72' },
    message: { fontSize: 13, color: '#636E72', lineHeight: 18 },
    dateText: { fontSize: 10, color: '#B2BEC3', marginTop: 8, fontWeight: '600' },
    emptyContainer: { alignItems: 'center', marginTop: 100 },
    emptyText: { marginTop: 15, color: '#636E72', fontSize: 14 }
});

export default Notifications;