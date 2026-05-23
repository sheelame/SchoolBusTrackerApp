import { View, Text, TextInput, StyleSheet } from 'react-native';
import React from 'react';

const InputBox = ({
  inputTitle,
  autoComplete,
  keyboardType,
  secureTextEntry = false,
  value,
  setValue,
}) => {
  return (
    <View style={styles.inputGroup}>
      <Text style={styles.label}>{inputTitle}</Text>
      <TextInput
        style={styles.inputBox}
        autoCorrect={false}
        keyboardType={keyboardType}
        autoComplete={autoComplete}
        secureTextEntry={secureTextEntry}
        value={value}
        onChangeText={(text) => setValue(text)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  inputGroup: {
    marginBottom: 20, // space between each input group
  },
  label: {
    marginBottom: 6,
    fontSize: 15,
    fontWeight: '600',
    color: '#5D4B66',
  },
  inputBox: {
    backgroundColor: '#fff',
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: '#E0C3FC',
    fontSize: 16,
    color: '#5D4B66',
    shadowColor: '#A78BCA',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
});

export default InputBox;
