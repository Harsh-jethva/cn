import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useAuth } from '../state/auth.context';
import { CampusNavLogo } from '../components/CampusNavLogo';

interface RegisterScreenProps {
  onNavigateLogin: () => void;
}

/**
 * Custom deterministic Eye / Eye-Off icon for password visibility toggle
 */
const PasswordEyeIcon: React.FC<{ visible: boolean; color?: string }> = ({
  visible,
  color = '#64748B',
}) => {
  return (
    <View style={styles.eyeIconContainer}>
      {/* Eye outer contour */}
      <View
        style={[
          styles.eyeOutline,
          {
            borderColor: color,
          },
        ]}
      >
        {/* Center pupil */}
        <View
          style={[
            styles.eyePupil,
            {
              backgroundColor: color,
            },
          ]}
        />
      </View>
      {/* Diagonal slash when hidden */}
      {!visible && (
        <View
          style={[
            styles.eyeSlash,
            {
              backgroundColor: color,
            },
          ]}
        />
      )}
    </View>
  );
};

export const RegisterScreen: React.FC<RegisterScreenProps> = ({ onNavigateLogin }) => {
  const { register, isLoading, error, clearError } = useAuth();
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  // Focus tracking for input container border highlight
  const [focusedField, setFocusedField] = useState<'email' | 'fullName' | 'password' | null>(null);

  // Local field validation errors
  const [emailFieldError, setEmailFieldError] = useState<string | null>(null);
  const [nameFieldError, setNameFieldError] = useState<string | null>(null);
  const [passwordFieldError, setPasswordFieldError] = useState<string | null>(null);

  useEffect(() => {
    clearError();
    return () => {
      clearError();
    };
  }, []);

  const handleRegister = async () => {
    const trimmedEmail = email.trim();
    const trimmedName = fullName.trim();

    let hasClientError = false;

    if (!trimmedEmail) {
      setEmailFieldError('Email address is required.');
      hasClientError = true;
    } else if (!trimmedEmail.toLowerCase().endsWith('@charusat.edu.in')) {
      setEmailFieldError('Must be a valid @charusat.edu.in email address.');
      hasClientError = true;
    } else {
      setEmailFieldError(null);
    }

    if (!trimmedName) {
      setNameFieldError('Full name is required.');
      hasClientError = true;
    } else {
      setNameFieldError(null);
    }

    if (!password) {
      setPasswordFieldError('Password is required.');
      hasClientError = true;
    } else if (password.length < 8) {
      setPasswordFieldError('Password must be at least 8 characters.');
      hasClientError = true;
    } else {
      setPasswordFieldError(null);
    }

    if (hasClientError) return;

    try {
      const result = await register({ email: trimmedEmail, password, fullName: trimmedName });
      setInfoMessage(result.message);
    } catch {
      // Error handled by AuthContext
    }
  };

  // Derive field-specific error messages from AuthContext error if present
  const derivedEmailError =
    emailFieldError || (error && /email|charusat|domain/i.test(error) ? error : null);

  const derivedNameError = nameFieldError || (error && /name/i.test(error) ? error : null);

  const derivedPasswordError =
    passwordFieldError || (error && /password/i.test(error) ? error : null);

  return (
    <KeyboardAvoidingView
      style={styles.keyboardView}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.card}>
          {/* Header branding */}
          <View style={styles.logoWrapper}>
            <CampusNavLogo size={52} variant="mark" />
          </View>
          <Text style={styles.title}>CHARUSAT Student Registration</Text>
          <Text style={styles.subtitle}>Sign up with your CHARUSAT student email (@charusat.edu.in)</Text>

          {/* General API error banner */}
          {error && !derivedEmailError && !derivedNameError && !derivedPasswordError && (
            <View style={styles.errorBox} testID="register-error-box">
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {error && (derivedEmailError || derivedNameError || derivedPasswordError) && (
            <View style={styles.errorBox} testID="register-error-box">
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {infoMessage ? (
            <View style={styles.successBox} testID="register-success-box">
              <Text style={styles.successText}>Account created successfully.</Text>
              <Text style={styles.instructionSubtext}>Your CHARUSAT student account is ready.</Text>
              <TouchableOpacity
                style={styles.loginReturnButton}
                onPress={onNavigateLogin}
                accessibilityRole="button"
                accessibilityLabel="Log In"
                testID="proceed-login-btn"
              >
                <Text style={styles.loginReturnButtonText}>Log In</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.formContainer}>
              {/* 1. EMAIL FIELD */}
              <View style={styles.fieldGroup}>
                <Text style={styles.inputLabel}>Email address</Text>
                <View
                  style={[
                    styles.inputContainer,
                    focusedField === 'email' && styles.inputContainerFocused,
                    derivedEmailError && styles.inputContainerError,
                  ]}
                >
                  <TextInput
                    style={styles.input}
                    placeholder="Enter your CHARUSAT email"
                    placeholderTextColor="#94A3B8"
                    value={email}
                    onChangeText={(t) => {
                      clearError();
                      setEmailFieldError(null);
                      setEmail(t);
                    }}
                    onFocus={() => setFocusedField('email')}
                    onBlur={() => setFocusedField(null)}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="email-address"
                    testID="register-email-input"
                    accessibilityLabel="Email address"
                  />
                </View>
                {derivedEmailError ? (
                  <Text style={styles.fieldErrorText}>{derivedEmailError}</Text>
                ) : null}
              </View>

              {/* 2. FULL NAME FIELD */}
              <View style={styles.fieldGroup}>
                <Text style={styles.inputLabel}>Full name</Text>
                <View
                  style={[
                    styles.inputContainer,
                    focusedField === 'fullName' && styles.inputContainerFocused,
                    derivedNameError && styles.inputContainerError,
                  ]}
                >
                  <TextInput
                    style={styles.input}
                    placeholder="Enter your full name"
                    placeholderTextColor="#94A3B8"
                    value={fullName}
                    onChangeText={(t) => {
                      clearError();
                      setNameFieldError(null);
                      setFullName(t);
                    }}
                    onFocus={() => setFocusedField('fullName')}
                    onBlur={() => setFocusedField(null)}
                    autoCapitalize="words"
                    autoCorrect={false}
                    testID="register-fullname-input"
                    accessibilityLabel="Full name"
                  />
                </View>
                {derivedNameError ? (
                  <Text style={styles.fieldErrorText}>{derivedNameError}</Text>
                ) : null}
              </View>

              {/* 3. PASSWORD FIELD WITH SHOW/HIDE TOGGLE */}
              <View style={styles.fieldGroup}>
                <Text style={styles.inputLabel}>Password</Text>
                <View
                  style={[
                    styles.inputContainer,
                    focusedField === 'password' && styles.inputContainerFocused,
                    derivedPasswordError && styles.inputContainerError,
                  ]}
                >
                  <TextInput
                    style={styles.passwordInput}
                    placeholder="Create a password"
                    placeholderTextColor="#94A3B8"
                    value={password}
                    onChangeText={(t) => {
                      clearError();
                      setPasswordFieldError(null);
                      setPassword(t);
                    }}
                    onFocus={() => setFocusedField('password')}
                    onBlur={() => setFocusedField(null)}
                    secureTextEntry={!isPasswordVisible}
                    autoCapitalize="none"
                    autoCorrect={false}
                    testID="register-password-input"
                    accessibilityLabel="Password"
                  />
                  <TouchableOpacity
                    style={styles.eyeToggle}
                    onPress={() => setIsPasswordVisible((prev) => !prev)}
                    accessibilityRole="button"
                    accessibilityLabel={isPasswordVisible ? 'Hide password' : 'Show password'}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <PasswordEyeIcon visible={isPasswordVisible} color="#64748B" />
                  </TouchableOpacity>
                </View>
                {derivedPasswordError ? (
                  <Text style={styles.fieldErrorText}>{derivedPasswordError}</Text>
                ) : null}
              </View>

              {/* SUBMIT BUTTON */}
              <TouchableOpacity
                style={[styles.button, isLoading && styles.buttonDisabled]}
                onPress={handleRegister}
                disabled={isLoading}
                accessibilityRole="button"
                accessibilityLabel="Register Student Account"
                testID="register-submit-btn"
              >
                {isLoading ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.buttonText}>Register Student Account</Text>
                )}
              </TouchableOpacity>
            </View>
          )}

          {/* BACK TO LOGIN LINK */}
          <TouchableOpacity
            onPress={onNavigateLogin}
            style={styles.linkContainer}
            accessibilityRole="button"
            accessibilityLabel="Already have an account? Log in"
          >
            <Text style={styles.linkText}>Already have an account? Log in</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  keyboardView: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 24,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  logoWrapper: {
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1E3A8A',
    textAlign: 'center',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 20,
  },
  formContainer: {
    width: '100%',
  },
  fieldGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 6,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    minHeight: 52,
    paddingHorizontal: 14,
  },
  inputContainerFocused: {
    borderColor: '#1E3A8A',
    backgroundColor: '#FFFFFF',
  },
  inputContainerError: {
    borderColor: '#EF4444',
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#0F172A',
    paddingVertical: 12,
  },
  passwordInput: {
    flex: 1,
    fontSize: 16,
    color: '#0F172A',
    paddingVertical: 12,
  },
  eyeToggle: {
    padding: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  eyeIconContainer: {
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  eyeOutline: {
    width: 20,
    height: 13,
    borderWidth: 1.8,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  eyePupil: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  eyeSlash: {
    position: 'absolute',
    width: 20,
    height: 1.8,
    transform: [{ rotate: '-45deg' }],
    borderRadius: 1,
  },
  fieldErrorText: {
    color: '#DC2626',
    fontSize: 12,
    fontWeight: '500',
    marginTop: 4,
    marginLeft: 2,
  },
  errorBox: {
    backgroundColor: '#FEE2E2',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  errorText: {
    color: '#991B1B',
    fontSize: 13,
    fontWeight: '500',
  },
  successBox: {
    backgroundColor: '#DCFCE7',
    padding: 16,
    borderRadius: 8,
    marginBottom: 16,
  },
  successText: {
    color: '#166534',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  instructionSubtext: {
    color: '#15803D',
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 14,
  },
  loginReturnButton: {
    backgroundColor: '#166534',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    minHeight: 48,
    justifyContent: 'center',
  },
  loginReturnButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
  button: {
    backgroundColor: '#1E3A8A',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    minHeight: 52,
    elevation: 1,
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 16,
  },
  linkContainer: {
    marginTop: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    minHeight: 44,
  },
  linkText: {
    color: '#0284C7',
    fontSize: 14,
    fontWeight: '600',
  },
});
