import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, Alert, TouchableOpacity, ScrollView, Modal, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';

const Register = ({ navigation }) => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("parent");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [agreed, setAgreed] = useState(true);

  const getPasswordStrength = (pass) => {
    if (pass.length === 0) return { label: "", color: "transparent", width: "0%" };
    if (pass.length >= 8) return { label: "Strong password ✓", color: "#4CAF50", width: "60%" };
    return { label: "Weak password", color: "#FFA000", width: "30%" };
  };

  const strength = getPasswordStrength(password);

  const handleRegister = async () => {
    if (!name || !email || !password) return Alert.alert("Error", "Please fill all fields");
    if (!agreed) return Alert.alert("Error", "Please agree to the terms");

    try {
      setLoading(true);
      await axios.post("/auth/register", { name, email, password, role });
      setShowSuccess(true);
      setTimeout(() => {
        setShowSuccess(false);
        navigation.navigate("Login");
      }, 2500);
    } catch (error) {
      Alert.alert("Error", error.response?.data?.message || "Registration Failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.mainContainer}>
      {/* SUCCESS MODAL */}
      <Modal visible={showSuccess} transparent={true} animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.successCard}>
            <View style={styles.checkCircle}><Ionicons name="checkmark" size={60} color="#FFF" /></View>
            <Text style={styles.successTitle}>Account Created! Redirecting...</Text>
          </View>
        </View>
      </Modal>

      <ScrollView contentContainerStyle={styles.scrollContainer} bounces={false} showsVerticalScrollIndicator={false}>
        {/* Header Background */}
        <View style={styles.headerBackground}>
          <View style={styles.logoCircle}>
            <Ionicons name="bus" size={32} color="#FFF" />
          </View>
          <Text style={styles.brandTitle}>Create account</Text>
          <Text style={styles.brandSub}>Join the school transport community</Text>
        </View>

        {/* Glassmorphism Form Card */}
        <View style={styles.glassCard}>
          {/* Segmented Control */}
          <View style={styles.segmentedControl}>
            <TouchableOpacity 
                style={[styles.segment, role === 'parent' && styles.activeSegment]} 
                onPress={() => setRole('parent')}
            >
              <Text style={[styles.segmentText, role === 'parent' && styles.activeSegmentText]}>👨‍👩‍👧‍👦 Parent</Text>
            </TouchableOpacity>
            <TouchableOpacity 
                style={[styles.segment, role === 'driver' && styles.activeSegment]} 
                onPress={() => setRole('driver')}
            >
              <Text style={[styles.segmentText, role === 'driver' && styles.activeSegmentText]}>🚌 Driver</Text>
            </TouchableOpacity>
          </View>

          {/* Inputs */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>FULL NAME</Text>
            <View style={styles.inputWrapper}>
              <Ionicons name="person-outline" size={18} color="#7D61AC" style={styles.inputIcon} />
              <TextInput placeholder="Full name" 
                placeholderTextColor="#A0A0A0" style={styles.input} value={name} onChangeText={setName} />
            </View>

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

            {/* Strength Meter */}
            {password.length > 0 && (
              <View style={styles.strengthContainer}>
                <View style={styles.strengthBarBackground}>
                  <View style={[styles.strengthBarFill, { width: strength.width, backgroundColor: strength.color }]} />
                </View>
                <Text style={[styles.strengthText, { color: strength.color }]}>{strength.label}</Text>
              </View>
            )}
          </View>


          {/* Submit Button */}
          <TouchableOpacity style={styles.signUpBtn} onPress={handleRegister} disabled={loading}>
            {loading ? <ActivityIndicator color="#FFF" /> : (
              <View style={styles.btnContent}>
                <Text style={styles.signUpBtnText}>Create my account</Text>
              </View>
            )}
          </TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.navigate("Login")} style={styles.loginRedirect}>
          <Text style={styles.footerText}>Already have an account? <Text style={styles.loginLink}>Sign in</Text></Text>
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
    height: 280,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 40,
  },
  logoCircle: {
    width: 65,
    height: 65,
    borderRadius: 33,
    backgroundColor: 'rgba(255,255,255,0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  brandTitle: { fontSize: 24, fontWeight: '700', color: '#FFF' },
  brandSub: { fontSize: 13, color: 'rgba(255,255,255,0.85)', marginTop: 5 },
  
  // GLASS EFFECT CARD
  glassCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)', 
    marginHorizontal: 20,
    marginTop: -50,
    borderRadius: 25,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.8)',
  },

  segmentedControl: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F9',
    borderRadius: 12,
    padding: 4,
    marginBottom: 20,
  },
  segment: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10 },
  activeSegment: { backgroundColor: '#7D61AC' },
  segmentText: { fontSize: 12, fontWeight: '600', color: '#7D61AC' },
  activeSegmentText: { color: '#FFF' },

  label: { fontSize: 11, fontWeight: '800', color: '#7D61AC', marginBottom: 6, marginTop: 8, letterSpacing: 0.5 },
  inputWrapper: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: '#F3F4F9', 
    borderRadius: 10, 
    marginBottom: 12, 
    paddingHorizontal: 12, 
    height: 50 
  },
  inputIcon: { marginRight: 8 },
  input: { flex: 1, fontSize: 14, color: '#2D3436' },
  
  strengthContainer: { marginBottom: 12 },
  strengthBarBackground: { height: 4, backgroundColor: '#E0E0E0', borderRadius: 2, marginBottom: 4, width: '100%' },
  strengthBarFill: { height: '100%', borderRadius: 2 },
  strengthText: { fontSize: 11, fontWeight: '600' },
  
  termsRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 20, marginTop: 5 },
  termsText: { marginLeft: 8, fontSize: 12, color: '#636E72' },
  link: { color: '#7D61AC', fontWeight: '700' },

  signUpBtn: { 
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
  btnContent: { flexDirection: 'row', alignItems: 'center' },
  signUpBtnText: { color: '#FFF', fontWeight: 'bold', fontSize: 16, marginRight: 10 },
  
  loginRedirect: { marginTop: 20, alignItems: 'center', marginBottom: 20 },
  footerText: { color: '#A0A0A0', fontSize: 14, paddingBottom: 5 },
  loginLink: { color: '#7D61AC', fontWeight: '700' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  successCard: { backgroundColor: '#FFF', padding: 30, borderRadius: 20, alignItems: 'center' },
  checkCircle: { width: 50, height: 50, borderRadius: 40, backgroundColor: '#4CAF50', justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
  successTitle: { fontSize: 15, fontWeight: 'bold', color: '#2D3436' }
});

export default Register;