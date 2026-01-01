import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { ScrollView, StyleSheet, Switch, TouchableOpacity, useColorScheme, View } from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';

export default function ProfileScreen() {
    const { logout, resetDailySession } = useApp();
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const theme = Colors[colorScheme ?? 'light'];

    return (
        <ThemedView style={styles.container}>
            {/* 装饰性背景球体 */}
            <View style={styles.decorativeCircle1} />
            <View style={styles.decorativeCircle2} />

            <ScrollView
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {/* 头像区域 */}
                <Animated.View
                    entering={FadeInDown.duration(800).springify()}
                    style={styles.header}
                >
                    <ThemedText type="title" style={styles.username}>Ding</ThemedText>
                    <ThemedText style={styles.subtitle}>加入 Alche Me 第 3 天</ThemedText>
                </Animated.View>

                {/* 统计卡片 */}
                <Animated.View
                    entering={FadeInUp.delay(200).duration(800)}
                    style={styles.statsContainer}
                >
                    <View style={[styles.statCard, { backgroundColor: isDark ? '#2C2C2E' : '#FFF' }]}>
                        <Ionicons name="calendar" size={24} color={theme.tint} style={{ marginBottom: 8 }} />
                        <ThemedText style={styles.statValue}>15</ThemedText>
                        <ThemedText style={styles.statLabel}>记录天数</ThemedText>
                    </View>
                    <View style={[styles.statCard, { backgroundColor: isDark ? '#2C2C2E' : '#FFF' }]}>
                        <Ionicons name="flame" size={24} color="#FF6B6B" style={{ marginBottom: 8 }} />
                        <ThemedText style={styles.statValue}>5</ThemedText>
                        <ThemedText style={styles.statLabel}>连续打卡</ThemedText>
                    </View>
                </Animated.View>

                {/* 设置卡片 */}
                <Animated.View
                    entering={FadeInUp.delay(400).duration(800)}
                    style={[
                        styles.settingsCard,
                        { backgroundColor: isDark ? 'rgba(30,30,32,0.6)' : 'rgba(255,255,255,0.7)' }
                    ]}
                >
                    <ThemedText type="subtitle" style={styles.sectionTitle}>设置</ThemedText>

                    <View style={[styles.row, { borderBottomColor: theme.icon }]}>
                        <View style={styles.rowLeft}>
                            <Ionicons name="notifications-outline" size={22} color={theme.icon} style={styles.rowIcon} />
                            <ThemedText style={styles.rowText}>每日提醒</ThemedText>
                        </View>
                        <Switch
                            value={true}
                            trackColor={{ true: theme.tint, false: isDark ? '#3A3A3C' : '#E9E9EA' }}
                            thumbColor="#fff"
                        />
                    </View>

                    <View style={[styles.row, { borderBottomWidth: 0 }]}>
                        <View style={styles.rowLeft}>
                            <Ionicons name="eye-off-outline" size={22} color={theme.icon} style={styles.rowIcon} />
                            <ThemedText style={styles.rowText}>隐私模式</ThemedText>
                        </View>
                        <Switch
                            value={false}
                            trackColor={{ true: theme.tint, false: isDark ? '#3A3A3C' : '#E9E9EA' }}
                            thumbColor="#fff"
                        />
                    </View>
                </Animated.View>

                {/* 按钮区域 */}
                <Animated.View
                    entering={FadeInUp.delay(600).duration(800)}
                    style={styles.buttonSection}
                >
                    {/* 测试按钮 */}
                    <TouchableOpacity
                        style={styles.testButtonContainer}
                        onPress={resetDailySession}
                        activeOpacity={0.8}
                    >
                        <LinearGradient
                            colors={['rgba(247, 187, 56, 0.15)', 'rgba(247, 187, 56, 0.05)']}
                            style={styles.testButton}
                        >
                            <Ionicons name="refresh" size={20} color={theme.tint} style={{ marginRight: 8 }} />
                            <ThemedText style={[styles.testButtonText, { color: theme.tint }]}>
                                重置今日对话状态 (测试用)
                            </ThemedText>
                        </LinearGradient>
                    </TouchableOpacity>

                    {/* 退出登录按钮 */}
                    <TouchableOpacity
                        style={styles.logoutButtonContainer}
                        onPress={logout}
                        activeOpacity={0.8}
                    >
                        <LinearGradient
                            colors={['#ff4444', '#cc0000']}
                            style={styles.logoutButton}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                        >
                            <Ionicons name="log-out-outline" size={20} color="#fff" style={{ marginRight: 8 }} />
                            <ThemedText style={styles.logoutText}>退出登录</ThemedText>
                        </LinearGradient>
                    </TouchableOpacity>
                </Animated.View>
            </ScrollView>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    // 背景装饰球
    decorativeCircle1: {
        position: 'absolute',
        width: 280,
        height: 280,
        borderRadius: 140,
        backgroundColor: 'rgba(247, 187, 56, 0.08)',
        top: -80,
        right: -60,
        transform: [{ scale: 1.2 }],
    },
    decorativeCircle2: {
        position: 'absolute',
        width: 180,
        height: 180,
        borderRadius: 90,
        backgroundColor: 'rgba(247, 187, 56, 0.05)',
        bottom: 100,
        left: -70,
    },
    scrollContent: {
        paddingTop: 80,
        paddingHorizontal: 20,
        paddingBottom: 40,
    },
    // 头像区域
    header: {
        alignItems: 'center',
        marginBottom: 32,
    },
    avatarWrapper: {
        shadowColor: '#F7B731',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 16,
        elevation: 8,
        marginBottom: 16,
    },
    avatarGradient: {
        width: 100,
        height: 100,
        borderRadius: 50,
        justifyContent: 'center',
        alignItems: 'center',
    },
    username: {
        fontSize: 28,
        fontWeight: '700',
        marginBottom: 6,
        letterSpacing: 0.5,
    },
    subtitle: {
        fontSize: 14,
        opacity: 0.5,
        letterSpacing: 0.5,
    },
    // 统计卡片
    statsContainer: {
        flexDirection: 'row',
        marginBottom: 24,
        gap: 16,
    },
    statCard: {
        flex: 1,
        borderRadius: 20,
        padding: 20,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 2,
    },
    statValue: {
        fontSize: 26,
        fontWeight: '700',
        marginBottom: 4,
    },
    statLabel: {
        fontSize: 12,
        opacity: 0.5,
        fontWeight: '500',
    },
    // 设置卡片
    settingsCard: {
        borderRadius: 24,
        padding: 20,
        marginBottom: 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.03,
        shadowRadius: 10,
    },
    sectionTitle: {
        marginBottom: 20,
        fontSize: 20,
        fontWeight: '700',
    },
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 16,
        borderBottomWidth: StyleSheet.hairlineWidth,
    },
    rowLeft: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    rowIcon: {
        marginRight: 12,
        opacity: 0.7,
    },
    rowText: {
        fontSize: 16,
        fontWeight: '500',
    },
    // 按钮区域
    buttonSection: {
        gap: 16,
    },
    testButtonContainer: {
        borderRadius: 16,
        overflow: 'hidden',
    },
    testButton: {
        paddingVertical: 16,
        paddingHorizontal: 20,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 16,
        borderWidth: 1.5,
        borderColor: 'rgba(247, 187, 56, 0.3)',
    },
    testButtonText: {
        fontSize: 15,
        fontWeight: '600',
    },
    logoutButtonContainer: {
        borderRadius: 16,
        overflow: 'hidden',
        shadowColor: '#ff4444',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
        elevation: 3,
    },
    logoutButton: {
        paddingVertical: 16,
        paddingHorizontal: 20,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 16,
    },
    logoutText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '700',
        letterSpacing: 0.5,
    },
});
