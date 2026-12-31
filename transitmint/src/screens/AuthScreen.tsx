import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppTheme } from '../theme/theme';
import {
  AuthSession,
  evaluatePasswordStrength,
  signIn,
  signUp,
} from '../services/authService';

type AuthMode = 'login' | 'signup';

interface AuthScreenProps {
  theme: AppTheme;
  onAuthenticated: (session: AuthSession) => void;
  onToggleTheme: () => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  theme,
  onAuthenticated,
  onToggleTheme,
}) => {
  const c = theme.colors;
  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const isSignUp = mode === 'signup';
  const strength = evaluatePasswordStrength(password);

  const strengthColor =
    strength.label === 'Strong'
      ? c.success
      : strength.label === 'Fair'
      ? c.warning
      : c.danger;

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError('');
  };

  const handleSubmit = async () => {
    setError('');
    if (isSignUp && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const session = isSignUp
        ? await signUp({ name, email, password })
        : await signIn({ email, password });
      onAuthenticated(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: c.bg }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.content}
        >
          {/* Top Bar */}
          <View style={styles.topBar}>
            <View style={[styles.brandBadge, { backgroundColor: c.primarySoft }]}>
              <Ionicons name="subway" size={16} color={c.primary} />
              <Text style={[styles.brandText, { color: c.primary }]}>TransitMint</Text>
            </View>
            <Pressable
              onPress={onToggleTheme}
              accessibilityLabel="Toggle light or dark theme"
              style={[styles.themeBtn, { backgroundColor: c.surface, borderColor: c.border }]}
            >
              <Ionicons
                name={theme.mode === 'dark' ? 'sunny-outline' : 'moon-outline'}
                size={18}
                color={c.text}
              />
            </Pressable>
          </View>

          {/* Hero Copy */}
          <View style={styles.hero}>
            <View style={[styles.shieldCircle, { backgroundColor: c.passBg }]}>
              <Ionicons name="shield-checkmark" size={28} color="#5EEAD4" />
            </View>
            <Text style={[styles.title, { color: c.text }]}>
              {isSignUp ? 'Create your account' : 'Welcome back'}
            </Text>
            <Text style={[styles.subtitle, { color: c.textMuted }]}>
              {isSignUp
                ? 'Securely store your transit passes and trips on this device.'
                : 'Sign in to access your encrypted pass wallet and history.'}
            </Text>
          </View>

          {/* Mode Toggle */}
          <View style={[styles.segmented, { backgroundColor: c.surfaceMuted }]}>
            <Pressable
              onPress={() => switchMode('login')}
              style={[
                styles.segmentBtn,
                !isSignUp && { backgroundColor: c.surface },
              ]}
            >
              <Text
                style={[
                  styles.segmentText,
                  { color: !isSignUp ? c.text : c.textMuted },
                ]}
              >
                Sign In
              </Text>
            </Pressable>
            <Pressable
              onPress={() => switchMode('signup')}
              style={[
                styles.segmentBtn,
                isSignUp && { backgroundColor: c.surface },
              ]}
            >
              <Text
                style={[
                  styles.segmentText,
                  { color: isSignUp ? c.text : c.textMuted },
                ]}
              >
                Create Account
              </Text>
            </Pressable>
          </View>

          {/* Form Card */}
          <View style={[styles.formCard, { backgroundColor: c.surface, borderColor: c.border }]}>
            {isSignUp && (
              <View style={styles.field}>
                <Text style={[styles.label, { color: c.textMuted }]}>FULL NAME</Text>
                <View style={[styles.inputWrap, { backgroundColor: c.surfaceMuted, borderColor: c.border }]}>
                  <Ionicons name="person-outline" size={18} color={c.textMuted} />
                  <TextInput
                    value={name}
                    onChangeText={(v) => {
                      setName(v);
                      setError('');
                    }}
                    placeholder="Alex Morgan"
                    placeholderTextColor={c.textMuted}
                    autoCapitalize="words"
                    textContentType="name"
                    style={[styles.input, { color: c.text }]}
                  />
                </View>
              </View>
            )}

            <View style={styles.field}>
              <Text style={[styles.label, { color: c.textMuted }]}>EMAIL ADDRESS</Text>
              <View style={[styles.inputWrap, { backgroundColor: c.surfaceMuted, borderColor: c.border }]}>
                <Ionicons name="mail-outline" size={18} color={c.textMuted} />
                <TextInput
                  value={email}
                  onChangeText={(v) => {
                    setEmail(v);
                    setError('');
                  }}
                  placeholder="you@example.com"
                  placeholderTextColor={c.textMuted}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  textContentType="emailAddress"
                  style={[styles.input, { color: c.text }]}
                />
              </View>
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: c.textMuted }]}>PASSWORD</Text>
              <View style={[styles.inputWrap, { backgroundColor: c.surfaceMuted, borderColor: c.border }]}>
                <Ionicons name="lock-closed-outline" size={18} color={c.textMuted} />
                <TextInput
                  value={password}
                  onChangeText={(v) => {
                    setPassword(v);
                    setError('');
                  }}
                  placeholder={isSignUp ? 'Min. 8 chars, letters & numbers' : 'Enter your password'}
                  placeholderTextColor={c.textMuted}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  textContentType={isSignUp ? 'newPassword' : 'password'}
                  style={[styles.input, { color: c.text }]}
                />
                <Pressable onPress={() => setShowPassword((v) => !v)} hitSlop={8}>
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={19}
                    color={c.textMuted}
                  />
                </Pressable>
              </View>

              {isSignUp && password.length > 0 && (
                <View style={styles.strengthRow}>
                  <View style={[styles.strengthTrack, { backgroundColor: c.surfaceMuted }]}>
                    <View
                      style={[
                        styles.strengthFill,
                        {
                          width: `${Math.max(1, strength.score) * 33.33}%`,
                          backgroundColor: strengthColor,
                        },
                      ]}
                    />
                  </View>
                  <Text style={[styles.strengthLabel, { color: strengthColor }]}>
                    {strength.label}
                  </Text>
                </View>
              )}
            </View>

            {isSignUp && (
              <View style={styles.field}>
                <Text style={[styles.label, { color: c.textMuted }]}>CONFIRM PASSWORD</Text>
                <View style={[styles.inputWrap, { backgroundColor: c.surfaceMuted, borderColor: c.border }]}>
                  <Ionicons name="shield-checkmark-outline" size={18} color={c.textMuted} />
                  <TextInput
                    value={confirmPassword}
                    onChangeText={(v) => {
                      setConfirmPassword(v);
                      setError('');
                    }}
                    placeholder="Re-enter your password"
                    placeholderTextColor={c.textMuted}
                    secureTextEntry={!showConfirm}
                    autoCapitalize="none"
                    style={[styles.input, { color: c.text }]}
                  />
                  <Pressable onPress={() => setShowConfirm((v) => !v)} hitSlop={8}>
                    <Ionicons
                      name={showConfirm ? 'eye-off-outline' : 'eye-outline'}
                      size={19}
                      color={c.textMuted}
                    />
                  </Pressable>
                </View>
              </View>
            )}

            {error ? (
              <View style={[styles.errorBox, { backgroundColor: c.dangerSoft }]}>
                <Ionicons name="alert-circle-outline" size={17} color={c.danger} />
                <Text style={[styles.errorText, { color: c.danger }]}>{error}</Text>
              </View>
            ) : null}

            <Pressable
              onPress={handleSubmit}
              disabled={loading}
              style={({ pressed }) => [
                styles.submitBtn,
                { backgroundColor: c.primary, opacity: pressed || loading ? 0.88 : 1 },
              ]}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Text style={styles.submitText}>
                    {isSignUp ? 'Create Secure Account' : 'Sign In'}
                  </Text>
                  <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
                </>
              )}
            </Pressable>
          </View>

          {/* Security Footer */}
          <View style={[styles.securityNote, { backgroundColor: c.surface, borderColor: c.border }]}>
            <Ionicons name="lock-closed" size={15} color={c.primary} />
            <Text style={[styles.securityText, { color: c.textMuted }]}>
              Protected with salted SHA-256 password hashing and encrypted device storage (Android Keystore).
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 32,
    gap: 18,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brandBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  brandText: {
    fontSize: 13,
    fontWeight: '700',
  },
  themeBtn: {
    width: 38,
    height: 38,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hero: {
    gap: 8,
    marginTop: 4,
  },
  shieldCircle: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
  segmented: {
    flexDirection: 'row',
    borderRadius: 14,
    padding: 4,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 11,
    alignItems: 'center',
  },
  segmentText: {
    fontSize: 14,
    fontWeight: '700',
  },
  formCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 18,
    gap: 14,
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.7,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  input: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 0,
  },
  strengthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 2,
  },
  strengthTrack: {
    flex: 1,
    height: 5,
    borderRadius: 999,
    overflow: 'hidden',
  },
  strengthFill: {
    height: '100%',
    borderRadius: 999,
  },
  strengthLabel: {
    fontSize: 11,
    fontWeight: '700',
    width: 44,
    textAlign: 'right',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
  },
  submitBtn: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
    borderRadius: 16,
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  securityNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
  },
  securityText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
  },
});
