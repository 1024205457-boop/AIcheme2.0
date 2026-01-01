import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Toast } from '@/components/toast';
import { Colors } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { authService } from '@/services/auth';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Modal, ScrollView, StyleSheet, Switch, TextInput, TouchableOpacity, useColorScheme, View } from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';

export default function ProfileScreen() {
    const { logout, resetDailySession, user, token, loadUserProfile } = useApp();
    const router = useRouter();
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const theme = Colors[colorScheme ?? 'light'];
    const [loading, setLoading] = useState(false);

    // 编辑状态
    const [editModalVisible, setEditModalVisible] = useState(false);
    const [editType, setEditType] = useState<'nickname' | 'password'>('nickname');
    const [newNickname, setNewNickname] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [editError, setEditError] = useState('');
    const [editLoading, setEditLoading] = useState(false);

    // Toast 状态
    const [toastVisible, setToastVisible] = useState(false);
    const [toastMessage, setToastMessage] = useState('');

    // 页面加载时获取用户信息
    useEffect(() => {
        refreshProfile();
    }, []);

    const refreshProfile = async () => {
        try {
            setLoading(true);
            await loadUserProfile();
        } catch (error) {
            console.error('Failed to load profile:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = () => {
        Alert.alert(
            '退出登录',
            '确定要退出登录吗？',
            [
                {
                    text: '取消',
                    style: 'cancel',
                },
                {
                    text: '确定',
                    style: 'destructive',
                    onPress: async () => {
                        await logout();
                        router.replace('/auth');
                    },
                },
            ]
        );
    };

    // 格式化日期 - 简短版本
    const formatDate = (dateString?: string | null) => {
        if (!dateString) return '未知';
        try {
            const date = new Date(dateString);
            return date.toLocaleDateString('zh-CN', {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
            });
        } catch {
            return '未知';
        }
    };

    // 显示 Toast
    const showToast = (message: string) => {
        setToastMessage(message);
        setToastVisible(true);
    };

    // 计算注册天数
    const getJoinedDays = (createdAt?: string | null) => {
        if (!createdAt) return 0;
        try {
            const created = new Date(createdAt);
            const now = new Date();
            const diff = now.getTime() - created.getTime();
            return Math.floor(diff / (1000 * 60 * 60 * 24));
        } catch {
            return 0;
        }
    };

    // 打开编辑弹窗
    const openEditModal = (type: 'nickname' | 'password') => {
        setEditType(type);
        setEditError('');
        if (type === 'nickname') {
            setNewNickname(user?.nickname || '');
        } else {
            setNewPassword('');
            setConfirmPassword('');
        }
        setEditModalVisible(true);
    };

    // 关闭编辑弹窗
    const closeEditModal = () => {
        setEditModalVisible(false);
        setNewNickname('');
        setNewPassword('');
        setConfirmPassword('');
        setEditError('');
    };

    // 保存修改
    const handleSaveEdit = async () => {
        setEditError('');

        if (editType === 'nickname') {
            if (!newNickname || newNickname.trim() === '') {
                setEditError('请输入昵称');
                return;
            }
            if (newNickname === user?.nickname) {
                setEditError('昵称没有变化');
                return;
            }
        } else {
            if (!newPassword) {
                setEditError('请输入新密码');
                return;
            }
            if (newPassword.length < 6) {
                setEditError('密码长度至少6位');
                return;
            }
            if (newPassword !== confirmPassword) {
                setEditError('两次输入的密码不一致');
                return;
            }
        }

        if (!token) {
            setEditError('未登录，请重新登录');
            return;
        }

        setEditLoading(true);

        try {
            const updateData = editType === 'nickname'
                ? { nickname: newNickname.trim() }
                : { password: newPassword };

            const response = await authService.updateProfile(token, updateData);

            if (response.success) {
                closeEditModal();
                // 刷新用户信息
                await refreshProfile();
                // 显示 Toast
                showToast(editType === 'nickname' ? '昵称修改成功' : '密码修改成功');
            }
        } catch (error) {
            console.error('Update failed:', error);
            if (error instanceof Error) {
                setEditError(error.message);
            } else {
                setEditError('修改失败，请重试');
            }
        } finally {
            setEditLoading(false);
        }
    };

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
                    {loading ? (
                        <ActivityIndicator size="large" color={theme.tint} style={{ marginBottom: 16 }} />
                    ) : null}
                    <ThemedText type="title" style={styles.username}>
                        {user?.nickname || '用户'}
                    </ThemedText>
                    <ThemedText style={styles.subtitle}>
                        加入 Alche Me 第 {getJoinedDays(user?.created_at)} 天
                    </ThemedText>
                    {user?.phone && (
                        <ThemedText style={styles.phoneText}>
                            {user.phone}
                        </ThemedText>
                    )}
                </Animated.View>

                {/* 统计卡片 */}
                <Animated.View
                    entering={FadeInUp.delay(200).duration(800)}
                    style={styles.statsContainer}
                >
                    <View style={[styles.statCard, { backgroundColor: isDark ? '#2C2C2E' : '#FFF' }]}>
                        <Ionicons name="calendar" size={24} color={theme.tint} style={{ marginBottom: 8 }} />
                        <ThemedText style={styles.statValue}>{getJoinedDays(user?.created_at)}</ThemedText>
                        <ThemedText style={styles.statLabel}>注册天数</ThemedText>
                    </View>
                    <View style={[styles.statCard, { backgroundColor: isDark ? '#2C2C2E' : '#FFF' }]}>
                        <Ionicons name="time" size={24} color="#4ECDC4" style={{ marginBottom: 8 }} />
                        <ThemedText style={styles.statValue}>{formatDate(user?.created_at)}</ThemedText>
                        <ThemedText style={styles.statLabel}>注册时间</ThemedText>
                    </View>
                </Animated.View>

                {/* 用户记忆卡片 - 如果有的话 */}
                {user?.memory ? (
                    <Animated.View
                        entering={FadeInUp.delay(300).duration(800)}
                        style={[
                            styles.memoryCard,
                            { backgroundColor: isDark ? 'rgba(30,30,32,0.6)' : 'rgba(255,255,255,0.7)' }
                        ]}
                    >
                        <View style={styles.memoryHeader}>
                            <Ionicons name="sparkles" size={20} color={theme.tint} />
                            <ThemedText type="subtitle" style={styles.memoryTitle}>系统记忆</ThemedText>
                        </View>
                        <ThemedText style={styles.memoryText}>{user.memory}</ThemedText>
                    </Animated.View>
                ) : null}

                {/* 账户管理卡片 */}
                <Animated.View
                    entering={FadeInUp.delay(400).duration(800)}
                    style={[
                        styles.settingsCard,
                        { backgroundColor: isDark ? 'rgba(30,30,32,0.6)' : 'rgba(255,255,255,0.7)' }
                    ]}
                >
                    <ThemedText type="subtitle" style={styles.sectionTitle}>账户管理</ThemedText>

                    <TouchableOpacity
                        style={[styles.row, { borderBottomColor: theme.icon }]}
                        onPress={() => openEditModal('nickname')}
                        activeOpacity={0.6}
                    >
                        <View style={styles.rowLeft}>
                            <Ionicons name="person-outline" size={22} color={theme.icon} style={styles.rowIcon} />
                            <ThemedText style={styles.rowText}>修改昵称</ThemedText>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={theme.icon} />
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.row, { borderBottomWidth: 0 }]}
                        onPress={() => openEditModal('password')}
                        activeOpacity={0.6}
                    >
                        <View style={styles.rowLeft}>
                            <Ionicons name="lock-closed-outline" size={22} color={theme.icon} style={styles.rowIcon} />
                            <ThemedText style={styles.rowText}>修改密码</ThemedText>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={theme.icon} />
                    </TouchableOpacity>
                </Animated.View>

                {/* 设置卡片 */}
                <Animated.View
                    entering={FadeInUp.delay(450).duration(800)}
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
                        onPress={handleLogout}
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

            {/* 编辑弹窗 */}
            <Modal
                visible={editModalVisible}
                transparent={true}
                animationType="fade"
                onRequestClose={closeEditModal}
            >
                <View style={styles.modalOverlay}>
                    <View style={[styles.modalContent, { backgroundColor: isDark ? '#1C1C1E' : '#FFFFFF' }]}>
                        <View style={styles.modalHeader}>
                            <ThemedText type="subtitle" style={styles.modalTitle}>
                                {editType === 'nickname' ? '修改昵称' : '修改密码'}
                            </ThemedText>
                            <TouchableOpacity onPress={closeEditModal} style={styles.closeButton}>
                                <Ionicons name="close" size={24} color={theme.icon} />
                            </TouchableOpacity>
                        </View>

                        <View style={styles.modalBody}>
                            {editType === 'nickname' ? (
                                <View style={[styles.inputWrapper, { backgroundColor: isDark ? '#2C2C2E' : '#F7F8FA' }]}>
                                    <Ionicons name="person-outline" size={20} color={theme.icon} style={styles.inputIcon} />
                                    <TextInput
                                        placeholder="请输入新昵称"
                                        placeholderTextColor={isDark ? '#8E8E93' : '#A0A0A0'}
                                        style={[styles.modalInput, { color: theme.text }]}
                                        value={newNickname}
                                        onChangeText={setNewNickname}
                                        editable={!editLoading}
                                    />
                                </View>
                            ) : (
                                <>
                                    <View style={[styles.inputWrapper, { backgroundColor: isDark ? '#2C2C2E' : '#F7F8FA', marginBottom: 16 }]}>
                                        <Ionicons name="lock-closed-outline" size={20} color={theme.icon} style={styles.inputIcon} />
                                        <TextInput
                                            placeholder="请输入新密码"
                                            placeholderTextColor={isDark ? '#8E8E93' : '#A0A0A0'}
                                            style={[styles.modalInput, { color: theme.text }]}
                                            secureTextEntry
                                            value={newPassword}
                                            onChangeText={setNewPassword}
                                            editable={!editLoading}
                                        />
                                    </View>
                                    <View style={[styles.inputWrapper, { backgroundColor: isDark ? '#2C2C2E' : '#F7F8FA' }]}>
                                        <Ionicons name="shield-checkmark-outline" size={20} color={theme.icon} style={styles.inputIcon} />
                                        <TextInput
                                            placeholder="请确认新密码"
                                            placeholderTextColor={isDark ? '#8E8E93' : '#A0A0A0'}
                                            style={[styles.modalInput, { color: theme.text }]}
                                            secureTextEntry
                                            value={confirmPassword}
                                            onChangeText={setConfirmPassword}
                                            editable={!editLoading}
                                        />
                                    </View>
                                </>
                            )}

                            {editError ? (
                                <ThemedText style={styles.modalErrorText}>{editError}</ThemedText>
                            ) : null}
                        </View>

                        <View style={styles.modalFooter}>
                            <TouchableOpacity
                                style={[styles.modalButton, styles.cancelButton, { backgroundColor: isDark ? '#2C2C2E' : '#F0F0F0' }]}
                                onPress={closeEditModal}
                                disabled={editLoading}
                            >
                                <ThemedText style={styles.cancelButtonText}>取消</ThemedText>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.modalButton, styles.saveButton]}
                                onPress={handleSaveEdit}
                                disabled={editLoading}
                            >
                                <LinearGradient
                                    colors={editLoading ? ['#999999', '#666666'] : ['#000000', '#c89116']}
                                    start={{ x: 0, y: 0.5 }}
                                    end={{ x: 1, y: 0.5 }}
                                    locations={[0, 0.75]}
                                    style={styles.saveButtonGradient}
                                >
                                    <ThemedText style={styles.saveButtonText}>
                                        {editLoading ? '保存中...' : '保存'}
                                    </ThemedText>
                                </LinearGradient>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* Toast 提示 */}
            <Toast
                message={toastMessage}
                visible={toastVisible}
                onHide={() => setToastVisible(false)}
            />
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
        paddingBottom: 120,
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
        marginBottom: 8,
    },
    phoneText: {
        fontSize: 13,
        opacity: 0.4,
        letterSpacing: 1,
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
        fontSize: 16,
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
    memoryCard: {
        borderRadius: 24,
        padding: 20,
        marginBottom: 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.03,
        shadowRadius: 10,
    },
    memoryHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
        gap: 8,
    },
    memoryTitle: {
        fontSize: 18,
        fontWeight: '600',
    },
    memoryText: {
        fontSize: 14,
        lineHeight: 22,
        opacity: 0.7,
    },
    // 弹窗样式
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalContent: {
        width: '100%',
        maxWidth: 400,
        borderRadius: 24,
        padding: 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.3,
        shadowRadius: 20,
        elevation: 10,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 24,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: '700',
    },
    closeButton: {
        padding: 4,
    },
    modalBody: {
        marginBottom: 24,
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        height: 50,
        borderRadius: 12,
        paddingHorizontal: 16,
    },
    inputIcon: {
        marginRight: 12,
        opacity: 0.7,
    },
    modalInput: {
        flex: 1,
        height: '100%',
        fontSize: 16,
    },
    modalErrorText: {
        color: '#ff4444',
        fontSize: 14,
        marginTop: 12,
        textAlign: 'center',
    },
    modalFooter: {
        flexDirection: 'row',
        gap: 12,
    },
    modalButton: {
        flex: 1,
        height: 48,
        borderRadius: 12,
        overflow: 'hidden',
    },
    cancelButton: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    cancelButtonText: {
        fontSize: 16,
        fontWeight: '600',
    },
    saveButton: {
        overflow: 'hidden',
    },
    saveButtonGradient: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    saveButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '700',
    },
});
