import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
    KeyboardAvoidingView,
    Platform,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    useColorScheme,
    View,
} from 'react-native';
import Animated, { FadeInDown, FadeOutUp, Layout } from 'react-native-reanimated';

export default function AuthScreen() {
    const [isLogin, setIsLogin] = useState(true);
    const { login } = useApp();
    const router = useRouter();
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const theme = Colors[colorScheme ?? 'light'];

    // 表单状态
    const [phone, setPhone] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    // 定义符合现代审美的柔和背景色
    const inputBgColor = isDark ? '#2C2C2E' : '#F7F8FA';
    const placeholderColor = isDark ? '#8E8E93' : '#A0A0A0';

    // 验证手机号格式
    const validatePhone = (phone: string): boolean => {
        return /^1[3-9]\d{9}$/.test(phone);
    };

    // 验证密码长度
    const validatePassword = (password: string): boolean => {
        return password.length >= 6;
    };

    const handleAuth = async () => {
        // 清除之前的错误
        setError('');

        // 表单验证
        if (!phone || !password) {
            setError('请填写手机号和密码');
            return;
        }

        if (!validatePhone(phone)) {
            setError('手机号格式不正确，必须是11位数字');
            return;
        }

        if (!validatePassword(password)) {
            setError('密码长度至少6位');
            return;
        }

        if (!isLogin) {
            if (!confirmPassword) {
                setError('请输入确认密码');
                return;
            }
            if (password !== confirmPassword) {
                setError('两次输入的密码不一致');
                return;
            }
        }

        setLoading(true);

        try {
            const authService = require('@/services/auth').authService;

            if (isLogin) {
                // 登录
                const response = await authService.login(phone, password);
                if (response.success) {
                    await login(response.data.access_token, response.data.user);
                    router.replace('/onboarding');
                }
            } else {
                // 注册
                const response = await authService.register(phone, password);
                if (response.success) {
                    // 注册成功后自动登录
                    const loginResponse = await authService.login(phone, password);
                    if (loginResponse.success) {
                        await login(loginResponse.data.access_token, loginResponse.data.user);
                        router.replace('/onboarding');
                    }
                }
            }
        } catch (err) {
            console.error('Auth error:', err);
            if (err instanceof Error) {
                setError(err.message);
            } else {
                setError('操作失败，请重试');
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <ThemedView style={styles.container}>
            {/* 顶部淡渐变背景 */}
            <LinearGradient
                colors={['rgba(247, 187, 56, 1)', 'transparent']}
                style={styles.backgroundGradient}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.5, y: 1 }}
            />

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.keyboardView}
            >
                {/* 顶部标题区 */}
                <Animated.View entering={FadeInDown.delay(200).duration(800).springify()} style={styles.header}>
                    <View style={styles.logoPlaceholder}>
                        <Ionicons name="infinite" size={60} color={theme.tint} />
                    </View>
                    <ThemedText type="title" style={styles.title}>Alche Me</ThemedText>
                    <ThemedText style={styles.subtitle}>帧我</ThemedText>
                </Animated.View>

                <Animated.View layout={Layout.springify()} style={styles.formContainer}>
                    {/* 手机号输入框 */}
                    <View style={[styles.inputContainer, { backgroundColor: inputBgColor }]}>
                        <Ionicons name="phone-portrait-outline" size={20} color={theme.icon} style={styles.inputIcon} />
                        <TextInput
                            placeholder="手机号"
                            placeholderTextColor={placeholderColor}
                            keyboardType="phone-pad"
                            style={[styles.input, { color: theme.text }]}
                            selectionColor={theme.tint}
                            value={phone}
                            onChangeText={setPhone}
                            maxLength={11}
                            editable={!loading}
                        />
                    </View>

                    {/* 密码输入框 */}
                    <View style={[styles.inputContainer, { backgroundColor: inputBgColor }]}>
                        <Ionicons name="lock-closed-outline" size={20} color={theme.icon} style={styles.inputIcon} />
                        <TextInput
                            placeholder="密码"
                            placeholderTextColor={placeholderColor}
                            secureTextEntry
                            style={[styles.input, { color: theme.text }]}
                            selectionColor={theme.tint}
                            value={password}
                            onChangeText={setPassword}
                            editable={!loading}
                        />
                    </View>

                    {/* 确认密码 - 仅注册时显示 */}
                    {!isLogin && (
                        <Animated.View entering={FadeInDown} exiting={FadeOutUp}>
                            <View style={[styles.inputContainer, { backgroundColor: inputBgColor }]}>
                                <Ionicons name="shield-checkmark-outline" size={20} color={theme.icon} style={styles.inputIcon} />
                                <TextInput
                                    placeholder="确认密码"
                                    placeholderTextColor={placeholderColor}
                                    secureTextEntry
                                    style={[styles.input, { color: theme.text }]}
                                    selectionColor={theme.tint}
                                    value={confirmPassword}
                                    onChangeText={setConfirmPassword}
                                    editable={!loading}
                                />
                            </View>
                        </Animated.View>
                    )}

                    {/* 错误提示 */}
                    {error ? (
                        <Animated.View entering={FadeInDown}>
                            <ThemedText style={styles.errorText}>{error}</ThemedText>
                        </Animated.View>
                    ) : null}

                    {/* 主操作按钮 */}
                    <TouchableOpacity
                        onPress={handleAuth}
                        activeOpacity={0.8}
                        style={styles.buttonContainer}
                        disabled={loading}
                    >
                        <LinearGradient
                            colors={loading ? ['#999999', '#666666'] : ['#000000', '#c89116']}
                            start={{ x: 0, y: 0.5 }}
                            end={{ x: 1, y: 0.5 }}
                            locations={[0, 0.75]}
                            style={styles.gradientButton}
                        >
                            <ThemedText style={styles.buttonText}>
                                {loading ? '处理中...' : isLogin ? '登录' : '立即注册'}
                            </ThemedText>
                        </LinearGradient>
                    </TouchableOpacity>

                    {/* 切换模式 */}
                    <TouchableOpacity
                        onPress={() => setIsLogin(!isLogin)}
                        style={styles.switchButton}
                        activeOpacity={0.6}
                    >
                        <ThemedText style={styles.switchText}>
                            {isLogin ? '还没有账号？' : '已有账号？'}
                            <ThemedText style={[styles.switchTextHighlight, { color: theme.tint }]}>
                                {isLogin ? '去注册' : '去登录'}
                            </ThemedText>
                        </ThemedText>
                    </TouchableOpacity>
                </Animated.View>
            </KeyboardAvoidingView>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    backgroundGradient: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: '40%', // 覆盖上部区域
        opacity: 0.15, // 非常淡的透明度
    },
    keyboardView: {
        flex: 1,
        justifyContent: 'center',
        paddingHorizontal: 32,
    },
    header: {
        alignItems: 'center',
        marginBottom: 48,
    },
    logoPlaceholder: {
        marginBottom: 16,
        opacity: 0.9,
    },
    title: {
        fontSize: 32,
        fontWeight: '600',
        marginBottom: 8,
        letterSpacing: 0.5,
    },
    subtitle: {
        fontSize: 16,
        opacity: 0.5,
        letterSpacing: 4,
        fontWeight: '400',
    },
    formContainer: {
        width: '100%',
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        width: '100%',
        height: 56,
        borderRadius: 16, // 减小圆角 (28 -> 16)
        marginBottom: 16,
        paddingHorizontal: 20,
    },
    inputIcon: {
        marginRight: 12,
        opacity: 0.7,
    },
    input: {
        flex: 1,
        height: '100%',
        fontSize: 16,
        fontWeight: '400',
    },
    buttonContainer: {
        width: '100%',
        marginTop: 24,
    },
    gradientButton: {
        width: '100%',
        height: 56,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
    },
    buttonText: {
        color: '#fff',
        fontSize: 17,
        fontWeight: '600',
        letterSpacing: 1,
    },
    switchButton: {
        marginTop: 24,
        alignItems: 'center',
        padding: 10,
    },
    switchText: {
        fontSize: 14,
        opacity: 0.6,
    },
    switchTextHighlight: {
        fontSize: 14,
        fontWeight: '600',
        opacity: 1,
    },
    errorText: {
        color: '#ff4444',
        fontSize: 14,
        textAlign: 'center',
        marginTop: 8,
        marginBottom: 8,
    },
});
