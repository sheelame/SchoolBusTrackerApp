import React, { useState, useContext, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, Alert, TouchableOpacity, ScrollView, Modal, ActivityIndicator, Dimensions } from 'react-native';
import { AuthContext } from '../../context/authContext';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

const { width } = Dimensions.get('window');

const Login = ({ navigation }) => {
  const [state, setState] = useContext(AuthContext);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  useEffect(() => {
    const loadRememberedEmail = async () => {
      try {
        const savedEmail = await AsyncStorage.getItem("@remembered_email");
        if (savedEmail) {
          setEmail(savedEmail);
          setRememberMe(true);
        }
      } catch (error) {
        console.log("Error loading saved email", error);
      }
    };
    loadRememberedEmail();
  }, []);

  const handleSubmit = async () => {
    try {
      if (!email || !password) {
        Alert.alert("Error", "Please fill all fields");
        return;
      }
      setLoading(true);
      const { data } = await axios.post("/auth/login", { email, password });
      
      if (rememberMe) {
        await AsyncStorage.setItem("@remembered_email", email);
      } else {
        await AsyncStorage.removeItem("@remembered_email");
      }

      setState(data);
      await AsyncStorage.setItem("@auth", JSON.stringify(data));
      setLoading(false);

      const role = data?.user?.role;
      if (role === 'driver') navigation.replace("Home");
      else if (role === 'parent') navigation.replace("ParentHome");
      else if (role === 'admin') navigation.replace("Admin");
      else Alert.alert("Error", "User role not recognized.");

    } catch (error) {
      setLoading(false);
      Alert.alert("Login Failed", error.response?.data?.message || "Network Error");
    }
  };

  return (
    <View style={styles.mainContainer}>
      <Modal visible={loading} transparent={true} animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.loadingCard}>
            <ActivityIndicator size="large" color="#7D61AC" />
            <Text style={styles.loadingTitle}>Authenticating...</Text>
          </View>
        </View>
      </Modal>

      <ScrollView contentContainerStyle={styles.scrollContainer} bounces={false}>
        {/* Full-width Purple Header */}
        <View style={styles.headerBackground}>
          <View style={styles.logoCircle}>
            <Ionicons name="bus" size={32} color="#FFFFFF" />
          </View>
          <Text style={styles.brandTitle}>Welcome Back</Text>
          <Text style={styles.brandSub}>Sign in to your account</Text>
        </View>

        {/* The "Glass" Form Card */}
        <View style={styles.glassCard}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>EMAIL ADDRESS</Text>
            <View style={styles.inputWrapper}>
              <Ionicons name="mail-outline" size={18} color="#7D61AC" style={styles.inputIcon} />
              <TextInput 
                placeholder="Email address" 
                placeholderTextColor="#A0A0A0"
                style={styles.input} 
                value={email} 
                onChangeText={setEmail} 
                autoCapitalize="none"
              />
            </View>

            <Text style={styles.label}>PASSWORD</Text>
            <View style={styles.inputWrapper}>
              <Ionicons name="lock-closed-outline" size={18} color="#7D61AC" style={styles.inputIcon} />
              <TextInput 
                placeholder="••••••••••" 
                placeholderTextColor="#A0A0A0"
                style={styles.input} 
                secureTextEntry={!showPassword} 
                value={password} 
                onChangeText={setPassword} 
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                <Ionicons name={showPassword ? "eye-outline" : "eye-off-outline"} size={18} color="#A0A0A0" />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.optionsRow}>
            <TouchableOpacity style={styles.checkboxContainer} onPress={() => setRememberMe(!rememberMe)}>
              <Ionicons name={rememberMe ? "checkbox" : "square-outline"} size={20} color="#7D61AC" />
              <Text style={styles.rememberText}>Remember Me</Text>
            </TouchableOpacity>
            <TouchableOpacity><Text style={styles.forgotText}>Forgot?</Text></TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.signInBtn} onPress={handleSubmit}>
            <Text style={styles.signInBtnText}>Sign In</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => navigation.navigate("Register")} style={styles.registerRedirect}>
          <Text style={styles.footerText}>New here? <Text style={styles.registerLink}>Create Account</Text></Text>
        </TouchableOpacity>
        </View>


      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  mainContainer: { flex: 1, backgroundColor: '#F8F9FD' },
  scrollContainer: { flexGrow: 1 },
  headerBackground: {
    backgroundColor: '#7D61AC',
    height: 300,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 60,
  },
  logoCircle: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: 'rgba(255,255,255,0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  brandTitle: { fontSize: 26, fontWeight: '700', color: '#FFF' },
  brandSub: { fontSize: 14, color: 'rgba(255,255,255,0.85)', marginTop: 5 },
  
  // GLASS EFFECT CARD
  glassCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)', // High opacity white
    marginHorizontal: 25,
    marginTop: -60, // Overlap effect
    borderRadius: 25,
    padding: 25,
    // Shadow for depth
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.8)', // Reflective edge
  },

  label: { fontSize: 11, fontWeight: '800', color: '#7D61AC', marginBottom: 8, marginTop: 10, letterSpacing: 0.5 },
  inputWrapper: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: '#F3F4F9', 
    borderRadius: 12, 
    marginBottom: 15, 
    paddingHorizontal: 15, 
    height: 55 
  },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, fontSize: 15, color: '#2D3436' },
  optionsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 25 },
  checkboxContainer: { flexDirection: 'row', alignItems: 'center' },
  rememberText: { marginLeft: 8, color: '#636E72', fontSize: 13 },
  forgotText: { color: '#7D61AC', fontSize: 13, fontWeight: '600' },
  
  signInBtn: { 
    backgroundColor: '#7D61AC',
    paddingVertical: 16, 
    borderRadius: 15, 
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: "#7D61AC",
    shadowOpacity: 0.3,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 4 },
  },
  signInBtnText: { color: '#FFF', fontWeight: 'bold', fontSize: 16, marginRight: 10 },
  registerRedirect: { marginTop: 30, alignItems: 'center', marginBottom: 20 },
  footerText: { color: '#A0A0A0', fontSize: 14, marginBottom: 5 },
  registerLink: { color: '#7D61AC', fontWeight: '700' },
  
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  loadingCard: { backgroundColor: '#FFF', padding: 30, borderRadius: 20, alignItems: 'center', width: '70%' },
  loadingTitle: { marginTop: 15, fontSize: 16, color: '#2D3436', fontWeight: '500' }
});

export default Login;