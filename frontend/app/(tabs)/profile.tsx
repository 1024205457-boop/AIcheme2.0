import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { StyleSheet, Switch, TouchableOpacity, useColorScheme } from 'react-native';

export default function ProfileScreen() {
    const { logout, resetDailySession } = useApp();
    const colorScheme = useColorScheme();
    const theme = Colors[colorScheme ?? 'light'];

    return (
        <ThemedView style={styles.container}>
            <ThemedView style={styles.header}>
                <View style={styles.avatar}>
                    <IconSymbol name="person.fill" size={40} color="#fff" />
                </View>
                <ThemedText type="title">Ding</ThemedText>
                <ThemedText style={styles.subtitle}>加入 Alche Me 第 3 天</ThemedText>
            </ThemedView>

            <ThemedView style={styles.section}>
                <ThemedText type="subtitle" style={styles.sectionTitle}>设置</ThemedText>

                <View style={[styles.row, { borderBottomColor: theme.icon }]}>
                    <ThemedText>每日提醒</ThemedText>
                    <Switch value={true} trackColor={{ true: theme.tint }} />
                </View>

                <View style={[styles.row, { borderBottomColor: theme.icon }]}>
                    <ThemedText>隐私模式</ThemedText>
                    <Switch value={false} trackColor={{ true: theme.tint }} />
                </View>
            </ThemedView>

            <ThemedView style={styles.section}>
                <TouchableOpacity style={styles.button} onPress={resetDailySession}>
                    <ThemedText style={{ color: theme.tint }}>重置今日对话状态 (测试用)</ThemedText>
                </TouchableOpacity>

                <TouchableOpacity style={styles.logoutButton} onPress={logout}>
                    <ThemedText style={styles.logoutText}>退出登录</ThemedText>
                </TouchableOpacity>
            </ThemedView>
        </ThemedView>
    );
}

import { View } from 'react-native';

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 20,
        paddingTop: 60,
    },
    header: {
        alignItems: 'center',
        marginBottom: 40,
    },
    avatar: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#ccc',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 10,
    },
    subtitle: {
        opacity: 0.6,
        marginTop: 5,
    },
    section: {
        marginBottom: 30,
    },
    sectionTitle: {
        marginBottom: 15,
    },
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 15,
        borderBottomWidth: StyleSheet.hairlineWidth,
    },
    button: {
        paddingVertical: 15,
        alignItems: 'center',
    },
    logoutButton: {
        marginTop: 20,
        paddingVertical: 15,
        backgroundColor: '#ff4444',
        borderRadius: 10,
        alignItems: 'center',
    },
    logoutText: {
        color: '#fff',
        fontWeight: '600',
    },
});
