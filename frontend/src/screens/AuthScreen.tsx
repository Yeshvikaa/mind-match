import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import NeuralGlyph from '../components/NeuralGlyph';
import { COLORS, RADIUS, TYPE } from '../theme';

const AuthScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const initialMode = route.params?.initialMode === 'register' ? 'register' : 'login';
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>(initialMode);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const { login, register, resetPassword } = useAuth();

  const handleSubmit = async () => {
    setError('');
    setNotice('');
    setLoading(true);
    try {
      if (mode === 'login') {
        const data = await login(email, password);
        if (!data.success) {
          throw new Error(data.message);
        }
      } else if (mode === 'forgot') {
        if (password.length < 6) {
          throw new Error('New password must be at least 6 characters');
        }
        const data = await resetPassword(email, username, password);
        if (!data.success) {
          throw new Error(data.message);
        }
        setNotice(data.message || 'Password updated! You can now sign in.');
        setPassword('');
        setMode('login');
      } else {
        if (password.length < 6) {
          throw new Error('Password must be at least 6 characters');
        }
        const data = await register(username, email, password);
        if (!data.success) {
          throw new Error(data.message);
        }
      }
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.inner}>
          <TouchableOpacity
            style={styles.backWelcome}
            onPress={() => navigation.goBack()}>
            <Text style={styles.backWelcomeTxt}>← Back</Text>
          </TouchableOpacity>
          <View style={styles.brandRow}>
            <View style={styles.emblem}>
              <NeuralGlyph symbol="🧠" size={26} color={COLORS.darkInk} />
            </View>
            <View>
              <Text style={styles.kicker}>COGNITIVE TRAINING STUDIO</Text>
              <Text style={styles.title}>Mind Match</Text>
            </View>
          </View>

          <View style={styles.tabs}>
            <TouchableOpacity
              style={[styles.tab, mode === 'login' && styles.tabActive]}
              onPress={() => {
                setMode('login');
                setError('');
                setNotice('');
              }}>
              <Text style={[styles.tabText, mode === 'login' && styles.tabTextActive]}>SIGN IN</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, mode === 'register' && styles.tabActive]}
              onPress={() => {
                setMode('register');
                setError('');
                setNotice('');
              }}>
              <Text style={[styles.tabText, mode === 'register' && styles.tabTextActive]}>REGISTER</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.panel}>
            {(mode === 'register' || mode === 'forgot') && (
              <View style={styles.field}>
                <Text style={TYPE.micro}>{mode === 'forgot' ? 'VERIFY USERNAME' : 'USERNAME'}</Text>
                <TextInput
                  style={styles.input}
                  placeholder={mode === 'forgot' ? 'Enter your account username' : 'Choose a username'}
                  placeholderTextColor={COLORS.textMuted}
                  value={username}
                  onChangeText={setUsername}
                  autoCapitalize="none"
                />
              </View>
            )}

            <View style={styles.field}>
              <Text style={TYPE.micro}>EMAIL</Text>
              <TextInput
                style={styles.input}
                placeholder="explorer@domain.com"
                placeholderTextColor={COLORS.textMuted}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            <View style={styles.field}>
              <View style={styles.labelRow}>
                <Text style={TYPE.micro}>{mode === 'forgot' ? 'NEW PASSWORD' : 'PASSWORD'}</Text>
                {mode === 'login' && (
                  <TouchableOpacity
                    onPress={() => {
                      setMode('forgot');
                      setError('');
                      setNotice('');
                      setPassword('');
                    }}>
                    <Text style={styles.forgotLink}>Forgot password?</Text>
                  </TouchableOpacity>
                )}
              </View>
              <TextInput
                style={styles.input}
                placeholder={mode === 'login' ? '••••••••' : 'min. 6 characters'}
                placeholderTextColor={COLORS.textMuted}
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                onSubmitEditing={handleSubmit}
                returnKeyType="go"
              />
            </View>

            {!!notice && (
              <View style={styles.noticeBox}>
                <Text style={styles.noticeText}>{notice}</Text>
              </View>
            )}

            {!!error && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            <TouchableOpacity
              style={[styles.btnPrimary, loading && styles.disabled]}
              onPress={handleSubmit}
              disabled={loading}>
              <Text style={styles.btnTextDark}>
                {loading
                  ? 'AUTHENTICATING…'
                  : mode === 'login'
                    ? 'AUTHENTICATE →'
                    : mode === 'forgot'
                      ? 'RESET PASSWORD →'
                      : 'INITIALIZE ACCOUNT →'}
              </Text>
            </TouchableOpacity>

            {mode === 'forgot' && (
              <TouchableOpacity
                style={styles.backLoginBtn}
                onPress={() => {
                  setMode('login');
                  setError('');
                  setNotice('');
                }}>
                <Text style={styles.forgotLink}>← Back to Sign In</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  inner: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    gap: 18,
    backgroundColor: COLORS.glass,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    borderRadius: RADIUS.xl,
    padding: 26,
    ...(Platform.OS === 'web'
      ? ({
          backdropFilter: 'blur(20px) saturate(1.25)',
          WebkitBackdropFilter: 'blur(20px) saturate(1.25)',
          boxShadow:
            'inset 0 1px 0 rgba(255,255,255,0.28), 0 24px 60px -24px rgba(30,28,20,0.5)',
        } as any)
      : {}),
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  backWelcome: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  backWelcomeTxt: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  emblem: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kicker: { ...TYPE.micro, fontSize: 10, color: COLORS.mint },
  title: { fontSize: 26, fontWeight: '800', color: COLORS.textPrimary, letterSpacing: -0.3 },
  tabs: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.09)',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.pill,
    padding: 4,
    gap: 4,
  },
  tab: { flex: 1, paddingVertical: 10, borderRadius: RADIUS.pill, alignItems: 'center' },
  tabActive: { backgroundColor: '#FFFFFF' },
  tabText: { ...TYPE.mono, color: COLORS.textSecondary, fontWeight: '800', fontSize: 11 },
  tabTextActive: { color: '#1b1d19' },
  panel: {
    backgroundColor: 'rgba(255, 255, 255, 0.075)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    borderRadius: RADIUS.lg,
    padding: 20,
    gap: 14,
  },
  field: { gap: 6 },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  forgotLink: { color: COLORS.mint, fontSize: 12, fontWeight: '700' },
  backLoginBtn: { alignItems: 'center', paddingVertical: 4 },
  noticeBox: {
    borderLeftWidth: 3,
    borderLeftColor: COLORS.mint,
    backgroundColor: 'rgba(142, 240, 214, 0.14)',
    borderRadius: RADIUS.xs,
    padding: 10,
  },
  noticeText: { color: COLORS.mint, fontSize: 12, fontWeight: '700' },
  input: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: COLORS.textPrimary,
    fontSize: 14,
  },
  errorBox: {
    borderLeftWidth: 3,
    borderLeftColor: COLORS.danger,
    backgroundColor: 'rgba(255, 59, 92, 0.12)',
    padding: 10,
  },
  errorText: { color: '#fda4af', fontSize: 12, fontWeight: '700' },
  btnPrimary: {
    backgroundColor: COLORS.mint,
    borderRadius: RADIUS.pill,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 4,
  },
  btnSecondary: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: COLORS.borderHighlight,
    borderRadius: RADIUS.pill,
    paddingVertical: 14,
    alignItems: 'center',
  },
  btnTextDark: { ...TYPE.mono, color: COLORS.darkInk, fontWeight: '900', fontSize: 12, letterSpacing: 1.4 },
  btnTextLight: { ...TYPE.mono, color: COLORS.textPrimary, fontWeight: '800', fontSize: 12, letterSpacing: 1.2 },
  divider: { height: 1, backgroundColor: COLORS.border },
  disabled: { opacity: 0.5 },
});

export default AuthScreen;
