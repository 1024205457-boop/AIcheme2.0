import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { SuggestionResponse } from '@/services/suggestion';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import {
    Dimensions,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    useColorScheme,
    View
} from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';

// 心情图片映射
const MOOD_IMAGES = {
    good: require('@/assets/images/good-emo.png'),
    mid: require('@/assets/images/mid-emo.png'),
    bad: require('@/assets/images/bad-emo.png'),
};

// 心情类型到文字描述的映射
const MOOD_DESCRIPTIONS = {
    good: {
        title: '美好的一天',
        description: '今天的你充满活力，心情愉悦，继续保持这份好心情吧！',
        color: '#4CAF50',
    },
    mid: {
        title: '平静的一天',
        description: '今天的心情平静如水，也许可以尝试做些让自己开心的事情。',
        color: '#FF9800',
    },
    bad: {
        title: '需要关爱的一天',
        description: '今天可能不太顺利，但请记住，明天会更好，给自己一个拥抱吧。',
        color: '#F44336',
    },
};

const SCREEN_WIDTH = Dimensions.get('window').width;

export default function MomentDetailScreen() {
    const params = useLocalSearchParams();
    const router = useRouter();
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const theme = Colors[colorScheme ?? 'light'];

    const { day, month, year, mood, moodType, suggestionData } = params;
    const moodTypeStr = (moodType as 'good' | 'mid' | 'bad') || 'good';
    const moodInfo = MOOD_DESCRIPTIONS[moodTypeStr];

    let realSuggestion: SuggestionResponse | null = null;
    try {
        if (suggestionData) {
            realSuggestion = JSON.parse(suggestionData as string);
        }
    } catch (e) {
        console.error('Failed to parse suggestion data', e);
    }

    return (
        <ThemedView style={styles.container}>
            {/* 装饰性背景 */}
            <View style={[styles.decorativeCircle, { backgroundColor: `${moodInfo.color}20` }]} />

            {/* 顶部导航栏 */}
            <Animated.View
                entering={FadeInDown.duration(600)}
                style={[styles.header, { backgroundColor: isDark ? '#1C1C1E' : '#FFF' }]}
            >
                <TouchableOpacity
                    onPress={() => router.back()}
                    style={styles.backButton}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                    <Ionicons name="arrow-back" size={24} color={theme.text} />
                </TouchableOpacity>
                <ThemedText style={styles.headerTitle}>心情详情</ThemedText>
                <View style={{ width: 40 }} />
            </Animated.View>

            <ScrollView
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {/* 日期卡片 */}
                <Animated.View
                    entering={FadeInUp.delay(200).duration(800)}
                    style={[styles.dateCard, { backgroundColor: isDark ? '#2C2C2E' : '#FFF' }]}
                >
                    <ThemedText style={styles.dateText}>
                        {year}年{month}月{day}日
                    </ThemedText>
                </Animated.View>

                {/* 心情图片卡片 */}
                <Animated.View
                    entering={FadeInUp.delay(300).duration(800)}
                    style={[styles.moodCard, { backgroundColor: isDark ? '#2C2C2E' : '#FFF' }]}
                >
                    <View style={styles.moodImageWrapper}>
                        <Animated.Image
                            source={MOOD_IMAGES[moodTypeStr]}
                            style={styles.moodImage}
                            resizeMode="contain"
                        />
                    </View>
                    {mood && <ThemedText style={styles.moodEmoji}>{mood}</ThemedText>}
                    <View style={[styles.moodTypeBadge, { backgroundColor: `${moodInfo.color}20` }]}>
                        <ThemedText style={[styles.moodTypeText, { color: moodInfo.color }]}>
                            {moodInfo.title}
                        </ThemedText>
                    </View>
                </Animated.View>

                {/* 心情描述卡片 */}
                <Animated.View
                    entering={FadeInUp.delay(400).duration(800)}
                    style={[styles.descriptionCard, { backgroundColor: isDark ? '#2C2C2E' : '#FFF' }]}
                >
                    <View style={styles.descriptionHeader}>
                        <Ionicons name="chatbubble-ellipses" size={24} color={moodInfo.color} />
                        <ThemedText style={styles.descriptionTitle}>
                            {realSuggestion ? 'AI 专属建议' : '心情分析'}
                        </ThemedText>
                    </View>
                    <ThemedText style={styles.descriptionText}>
                        {realSuggestion ? realSuggestion.main_content : moodInfo.description}
                    </ThemedText>
                </Animated.View>

                {/* 统计信息卡片 */}
                <Animated.View
                    entering={FadeInUp.delay(500).duration(800)}
                    style={styles.statsRow}
                >
                    <View style={[styles.statBox, { backgroundColor: isDark ? '#2C2C2E' : '#FFF' }]}>
                        <Ionicons name="calendar" size={24} color="#F7B731" />
                        <ThemedText style={styles.statLabel}>记录天数</ThemedText>
                        <ThemedText style={styles.statValue}>12天</ThemedText>
                    </View>
                    <View style={[styles.statBox, { backgroundColor: isDark ? '#2C2C2E' : '#FFF' }]}>
                        <Ionicons name="flame" size={24} color="#FF6B6B" />
                        <ThemedText style={styles.statLabel}>连续打卡</ThemedText>
                        <ThemedText style={styles.statValue}>5天</ThemedText>
                    </View>
                </Animated.View>

                {/* 操作按钮 */}
                <Animated.View
                    entering={FadeInUp.delay(600).duration(800)}
                    style={styles.actionButtons}
                >
                    <TouchableOpacity
                        style={styles.actionButton}
                        onPress={() => router.back()}
                        activeOpacity={0.8}
                    >
                        <LinearGradient
                            colors={['#F7B731', '#E1A32A']}
                            style={styles.actionButtonGradient}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                        >
                            <Ionicons name="checkmark-circle" size={24} color="#FFF" />
                            <ThemedText style={styles.actionButtonText}>完成</ThemedText>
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
    decorativeCircle: {
        position: 'absolute',
        width: 400,
        height: 400,
        borderRadius: 200,
        top: -200,
        right: -100,
        opacity: 0.3,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingTop: 60,
        paddingBottom: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    backButton: {
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'flex-start',
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '700',
    },
    scrollContent: {
        padding: 20,
        paddingTop: 30,
    },
    dateCard: {
        borderRadius: 20,
        padding: 20,
        alignItems: 'center',
        marginBottom: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 2,
    },
    dateText: {
        fontSize: 20,
        fontWeight: '700',
        letterSpacing: 1,
    },
    moodCard: {
        borderRadius: 24,
        padding: 30,
        alignItems: 'center',
        marginBottom: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 2,
    },
    moodImageWrapper: {
        width: 150,
        height: 150,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 20,
    },
    moodImage: {
        width: 140,
        height: 140,
    },
    moodEmoji: {
        fontSize: 60,
        marginBottom: 20,
    },
    moodTypeBadge: {
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 20,
    },
    moodTypeText: {
        fontSize: 16,
        fontWeight: '700',
    },
    descriptionCard: {
        borderRadius: 20,
        padding: 24,
        marginBottom: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 2,
    },
    descriptionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
        gap: 12,
    },
    descriptionTitle: {
        fontSize: 18,
        fontWeight: '700',
    },
    descriptionText: {
        fontSize: 15,
        lineHeight: 24,
        opacity: 0.7,
    },
    statsRow: {
        flexDirection: 'row',
        gap: 16,
        marginBottom: 30,
    },
    statBox: {
        flex: 1,
        borderRadius: 20,
        padding: 20,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 2,
        gap: 8,
    },
    statLabel: {
        fontSize: 13,
        opacity: 0.6,
    },
    statValue: {
        fontSize: 18,
        fontWeight: '700',
    },
    actionButtons: {
        gap: 12,
    },
    actionButton: {
        borderRadius: 16,
        overflow: 'hidden',
    },
    actionButtonGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 18,
        gap: 10,
    },
    actionButtonText: {
        color: '#FFF',
        fontSize: 18,
        fontWeight: '700',
    },
});
