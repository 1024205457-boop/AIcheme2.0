import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { Ionicons } from '@expo/vector-icons';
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
    const theme = Colors[colorScheme ?? 'light'];

    const handleAuth = () => {
        // 模拟认证成功
        login();
        // 路由跳转将由 Layout 中的 useEffect 处理，或者手动跳转
        // 这里先手动跳转到 onboarding，实际会被 Layout 拦截重定向
        router.replace('/onboarding');
    };

    return (
        <ThemedView style={styles.container}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.keyboardView}
            >
                <Animated.View entering={FadeInDown.delay(200).duration(1000).springify()} style={styles.header}>
                    <ThemedText type="title" style={styles.title}>Alche Me</ThemedText>
                    <ThemedText style={styles.subtitle}>帧我</ThemedText>
                </Animated.View>

                <Animated.View layout={Layout.springify()} style={styles.formContainer}>
                    {/* 手机号输入框 */}
                    <View style={[styles.inputContainer, { backgroundColor: theme.background, borderColor: theme.icon }]}>
                        <Ionicons name="phone-portrait-outline" size={20} color={theme.icon} style={styles.inputIcon} />
                        <TextInput
                            placeholder="手机号"
                            placeholderTextColor="#999"
                            keyboardType="phone-pad"
                            style={[styles.input, { color: theme.text }]}
                        />
                    </View>

                    {/* 密码输入框 */}
                    <View style={[styles.inputContainer, { backgroundColor: theme.background, borderColor: theme.icon }]}>
                        <Ionicons name="lock-closed-outline" size={20} color={theme.icon} style={styles.inputIcon} />
                        <TextInput
                            placeholder="密码"
                            placeholderTextColor="#999"
                            secureTextEntry
                            style={[styles.input, { color: theme.text }]}
                        />
                    </View>

                    {/* 确认密码 - 仅注册时显示 */}
                    {!isLogin && (
                        <Animated.View entering={FadeInDown} exiting={FadeOutUp}>
                            <View style={[styles.inputContainer, { backgroundColor: theme.background, borderColor: theme.icon }]}>
                                <Ionicons name="shield-checkmark-outline" size={20} color={theme.icon} style={styles.inputIcon} />
                                <TextInput
                                    placeholder="确认密码"
                                    placeholderTextColor="#999"
                                    secureTextEntry
                                    style={[styles.input, { color: theme.text }]}
                                />
                            </View>
                        </Animated.View>
                    )}

                    <TouchableOpacity
                        style={[styles.button, { backgroundColor: theme.tint, shadowColor: theme.tint }]}
                        onPress={handleAuth}
                        activeOpacity={0.8}
                    >
                        <ThemedText style={styles.buttonText}>{isLogin ? '登录' : '注册'}</ThemedText>
                    </TouchableOpacity>

                    <TouchableOpacity
                        onPress={() => setIsLogin(!isLogin)}
                        style={styles.switchButton}
                        activeOpacity={0.6}
                    >
                        <ThemedText style={styles.switchText}>
                            {isLogin ? '还没有账号？去注册' : '已有账号？去登录'}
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
    keyboardView: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    header: {
        alignItems: 'center',
        marginBottom: 50,
    },
    title: {
        fontSize: 48,
        fontWeight: '700',
        marginBottom: 10,
        letterSpacing: 1,
    },
    subtitle: {
        fontSize: 20,
        opacity: 0.6,
        letterSpacing: 5,
    },
    formContainer: {
        width: '100%',
        maxWidth: 340,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        width: '100%',
        height: 56,
        borderRadius: 16,
        borderWidth: 1,
        marginBottom: 16,
        paddingHorizontal: 16,
        opacity: 0.9,
    },
    inputIcon: {
        marginRight: 12,
    },
    input: {
        flex: 1,
        height: '100%',
        fontSize: 16,
    },
    button: {
        width: '100%',
        height: 56,
        borderRadius: 28,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 24,
        shadowOffset: {
            width: 0,
            height: 4,
        },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 5,
    },
    buttonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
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
});
