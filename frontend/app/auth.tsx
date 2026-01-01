import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, TextInput, TouchableOpacity, useColorScheme } from 'react-native';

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
            <ThemedText type="title" style={styles.title}>Alche Me</ThemedText>
            <ThemedText style={styles.subtitle}>帧我</ThemedText>

            <ThemedView style={styles.formContainer}>
                <TextInput
                    placeholder="邮箱 / 手机号"
                    placeholderTextColor="#999"
                    style={[styles.input, { borderColor: theme.icon, color: theme.text }]}
                />
                <TextInput
                    placeholder="密码"
                    placeholderTextColor="#999"
                    secureTextEntry
                    style={[styles.input, { borderColor: theme.icon, color: theme.text }]}
                />
                {!isLogin && (
                    <TextInput
                        placeholder="确认密码"
                        placeholderTextColor="#999"
                        secureTextEntry
                        style={[styles.input, { borderColor: theme.icon, color: theme.text }]}
                    />
                )}

                <TouchableOpacity style={[styles.button, { backgroundColor: theme.tint }]} onPress={handleAuth}>
                    <ThemedText style={styles.buttonText}>{isLogin ? '登录' : '注册'}</ThemedText>
                </TouchableOpacity>

                <TouchableOpacity onPress={() => setIsLogin(!isLogin)} style={styles.switchButton}>
                    <ThemedText style={styles.switchText}>
                        {isLogin ? '还没有账号？去注册' : '已有账号？去登录'}
                    </ThemedText>
                </TouchableOpacity>
            </ThemedView>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    title: {
        fontSize: 40,
        fontWeight: '300',
        marginBottom: 10,
        letterSpacing: 2,
    },
    subtitle: {
        fontSize: 18,
        opacity: 0.7,
        marginBottom: 60,
        letterSpacing: 4,
    },
    formContainer: {
        width: '100%',
        maxWidth: 320,
    },
    input: {
        width: '100%',
        height: 50,
        borderBottomWidth: 1,
        marginBottom: 20,
        fontSize: 16,
        paddingHorizontal: 10,
    },
    button: {
        width: '100%',
        height: 50,
        borderRadius: 25,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 20,
    },
    buttonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: '600',
    },
    switchButton: {
        marginTop: 20,
        alignItems: 'center',
    },
    switchText: {
        fontSize: 14,
        opacity: 0.6,
    },
});
