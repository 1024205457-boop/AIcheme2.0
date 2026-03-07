import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { memoryService } from '@/services/memory';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Dimensions, ScrollView, StyleSheet, TouchableOpacity, useColorScheme, View } from 'react-native';
import Animated, { FadeInDown, FadeInUp, Layout } from 'react-native-reanimated';

interface ConversationRecord {
    question: string;
    answer: string;
    layer: number;
    voiceEmotion: string;
}

const EMOTION_MAP: Record<string, string> = {
    angry: '愤怒',
    disgust: '厌恶',
    disgusted: '厌恶',
    fear: '恐惧',
    fearful: '恐惧',
    happy: '开心',
    neutral: '中性',
    sad: '悲伤',
    surprise: '惊讶',
    surprised: '惊讶'
};

const EMOTION_COLORS: Record<string, string> = {
    angry: '#FF4D4F',
    disgust: '#52C41A',
    disgusted: '#52C41A',
    fear: '#722ED1',
    fearful: '#722ED1',
    happy: '#FAAD14',
    neutral: '#8C8C8C',
    sad: '#1890FF',
    surprise: '#EB2F96',
    surprised: '#EB2F96'
};

const SCREEN_WIDTH = Dimensions.get('window').width;

export default function VoiceResultScreen() {
    const router = useRouter();
    const { token, loadUserProfile } = useApp();
    const params = useLocalSearchParams();
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const theme = Colors[colorScheme ?? 'light'];
    const [generating] = useState(false);
    const dailyMemorySavedRef = useRef(false);

    let conversationHistory: ConversationRecord[] = [];
    try {
        if (params.history) {
            conversationHistory = JSON.parse(params.history as string);
        }
    } catch (e) {
        console.error('Failed to parse history:', e);
    }

    // 每次完成三轮会话后，把当日摘要写入后端 users.memory（长期记忆）
    useEffect(() => {
        if (!token) return;
        if (dailyMemorySavedRef.current) return;
        if (!conversationHistory || conversationHistory.length === 0) return;

        dailyMemorySavedRef.current = true;

        const turns = conversationHistory.map((r) => ({
            question: r.question,
            answer: r.answer,
            layer: r.layer,
            voice_emotion: r.voiceEmotion || null,
        }));

        (async () => {
            try {
                const res = await memoryService.createDailySessionMemory(turns, token);
                if (!res?.success) {
                    console.warn('createDailySessionMemory failed:', res);
                    return;
                }
                try {
                    await loadUserProfile();
                } catch (_) {}
            } catch (e) {
                console.warn('createDailySessionMemory error:', e);
            }
        })();
    }, [token, params.history]);

    const handleGoToLimitedJournal = () => {
        router.push({
            pathname: '/limited-journal',
            params: { history: params.history as string },
        });
    };

    const getEmotionIcon = (emotion: string): keyof typeof Ionicons.glyphMap => {
        const iconMap: Record<string, keyof typeof Ionicons.glyphMap> = {
            happy: 'happy-outline',
            sad: 'sad-outline',
            angry: 'flame-outline',
            fear: 'alert-circle-outline',
            fearful: 'alert-circle-outline',
            surprise: 'bulb-outline',
            surprised: 'bulb-outline',
            disgust: 'thumbs-down-outline',
            disgusted: 'thumbs-down-outline',
            neutral: 'remove-circle-outline',
        };
        return iconMap[emotion] || 'ellipse-outline';
    };

    return (
        <ThemedView style={styles.container}>
            {/* 顶部淡渐变背景 */}
            <LinearGradient
                colors={['rgba(74, 144, 226, 0.15)', 'transparent']}
                style={styles.backgroundGradient}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.5, y: 1 }}
            />

            {/* 装饰性背景球体 */}
            <View style={styles.decorativeCircle1} />
            <View style={styles.decorativeCircle2} />

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.contentContainer}
                showsVerticalScrollIndicator={false}
            >
                <Animated.View entering={FadeInDown.delay(100).duration(800).springify()} style={styles.header}>
                    <View style={styles.headerIconWrapper}>
                        <LinearGradient
                            colors={['rgba(74, 144, 226, 0.3)', 'rgba(74, 144, 226, 0.05)']}
                            style={styles.iconGradient}
                        >
                            <Ionicons name="mic" size={32} color={theme.tint} />
                        </LinearGradient>
                    </View>
                    <ThemedText style={styles.headerTitle}>语音对话总结</ThemedText>
                    <ThemedText style={styles.headerSubtitle}>Voice Conversation Summary</ThemedText>
                </Animated.View>

                {conversationHistory.map((record, index) => (
                    <Animated.View
                        key={index}
                        entering={FadeInUp.delay(300 + index * 100).duration(800)}
                        layout={Layout.springify()}
                        style={[styles.conversationBlock, { backgroundColor: isDark ? 'rgba(30,30,32,0.8)' : 'rgba(255,255,255,0.9)' }]}
                    >
                        <View style={styles.layerBadge}>
                            <LinearGradient
                                colors={['#4A90E2', '#357ABD']}
                                style={StyleSheet.absoluteFill}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 1 }}
                            />
                            <ThemedText style={styles.layerText}>第 {record.layer} 层</ThemedText>
                        </View>

                        <View style={styles.conversationContent}>
                            <View style={styles.conversationItem}>
                                <ThemedText style={styles.conversationLabel}>问题</ThemedText>
                                <ThemedText style={styles.conversationText}>{record.question}</ThemedText>
                            </View>
                            <View style={styles.conversationItem}>
                                <ThemedText style={styles.conversationLabel}>回答</ThemedText>
                                <ThemedText style={styles.conversationText}>{record.answer}</ThemedText>
                            </View>
                        </View>

                        <View style={styles.analysisSection}>
                            <View style={styles.divider} />

                            <View style={styles.voiceSection}>
                                <ThemedText style={styles.sectionTitle}>语音情绪</ThemedText>
                                <View style={[
                                    styles.voiceTag, 
                                    { 
                                        backgroundColor: EMOTION_COLORS[record.voiceEmotion] 
                                            ? `${EMOTION_COLORS[record.voiceEmotion]}20` 
                                            : (isDark ? '#3A3A3C' : '#F0F0F0'),
                                        borderColor: EMOTION_COLORS[record.voiceEmotion] || 'transparent',
                                        borderWidth: EMOTION_COLORS[record.voiceEmotion] ? 1 : 0,
                                    }
                                ]}>
                                    <Ionicons 
                                        name={getEmotionIcon(record.voiceEmotion)} 
                                        size={20} 
                                        color={EMOTION_COLORS[record.voiceEmotion] || theme.icon} 
                                        style={{ marginRight: 8 }} 
                                    />
                                    <ThemedText style={[
                                        styles.voiceText,
                                        { color: EMOTION_COLORS[record.voiceEmotion] || theme.text }
                                    ]}>
                                        {EMOTION_MAP[record.voiceEmotion] || record.voiceEmotion || '未检测'}
                                    </ThemedText>
                                </View>
                            </View>
                        </View>
                    </Animated.View>
                ))}
            </ScrollView>

            <View style={[styles.footer, { backgroundColor: isDark ? '#151718' : '#ffffff', borderTopColor: isDark ? '#2C2C2E' : '#f0f0f0' }]}>
                <TouchableOpacity
                    style={styles.completeButton}
                    onPress={handleGoToLimitedJournal}
                    activeOpacity={0.8}
                    disabled={generating}
                >
                    <LinearGradient
                        colors={['#1a1a2e', '#4A90E2']}
                        style={StyleSheet.absoluteFill}
                        start={{ x: 0, y: 0.5 }}
                        end={{ x: 1, y: 0.5 }}
                        locations={[0, 0.75]}
                    />
                    {generating ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <Ionicons name="book-outline" size={20} color="#fff" style={{ marginRight: 8 }} />
                            <ThemedText style={styles.completeButtonText}>限定日记</ThemedText>
                        </View>
                    )}
                </TouchableOpacity>
            </View>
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
        height: '40%',
    },
    decorativeCircle1: {
        position: 'absolute',
        width: 300,
        height: 300,
        borderRadius: 150,
        backgroundColor: 'rgba(74, 144, 226, 0.08)',
        top: -100,
        right: -50,
    },
    decorativeCircle2: {
        position: 'absolute',
        width: 200,
        height: 200,
        borderRadius: 100,
        backgroundColor: 'rgba(74, 144, 226, 0.05)',
        top: 100,
        left: -80,
    },
    scrollView: {
        flex: 1,
    },
    contentContainer: {
        padding: 20,
        paddingTop: 60,
        paddingBottom: 40,
    },
    header: {
        alignItems: 'center',
        marginBottom: 32,
    },
    headerIconWrapper: {
        marginBottom: 16,
        shadowColor: '#4A90E2',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
    },
    iconGradient: {
        width: 64,
        height: 64,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerTitle: {
        fontSize: 28,
        fontWeight: '700',
        marginBottom: 4,
        letterSpacing: 0.5,
    },
    headerSubtitle: {
        fontSize: 14,
        opacity: 0.5,
        letterSpacing: 0.5,
    },
    conversationBlock: {
        marginBottom: 24,
        borderRadius: 24,
        padding: 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 12,
        elevation: 2,
        overflow: 'hidden',
    },
    layerBadge: {
        position: 'absolute',
        top: 0,
        left: 0,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderBottomRightRadius: 16,
        overflow: 'hidden',
    },
    layerText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: '700',
    },
    conversationContent: {
        marginTop: 20,
    },
    conversationItem: {
        marginBottom: 16,
    },
    conversationLabel: {
        fontSize: 12,
        fontWeight: '700',
        opacity: 0.5,
        marginBottom: 4,
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    conversationText: {
        fontSize: 16,
        lineHeight: 24,
        fontWeight: '400',
    },
    analysisSection: {
        marginTop: 8,
    },
    divider: {
        height: 1,
        backgroundColor: 'rgba(0,0,0,0.05)',
        marginVertical: 16,
    },
    sectionTitle: {
        fontSize: 14,
        fontWeight: '600',
        marginBottom: 12,
        opacity: 0.8,
    },
    voiceSection: {
        marginBottom: 8,
    },
    voiceTag: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 16,
    },
    voiceText: {
        fontSize: 16,
        fontWeight: '600',
    },
    footer: {
        padding: 20,
        paddingBottom: 40,
        borderTopWidth: 1,
    },
    completeButton: {
        height: 56,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        shadowColor: '#4A90E2',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 10,
        elevation: 5,
    },
    completeButtonText: {
        color: '#fff',
        fontSize: 17,
        fontWeight: '600',
        letterSpacing: 1,
        zIndex: 1,
    },
});
