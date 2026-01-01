import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Dimensions,
  Modal,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  useColorScheme,
  View
} from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeInUp, Layout, SlideInUp, ZoomIn } from 'react-native-reanimated';

// 心情图片映射
const MOOD_IMAGES = {
  good: require('@/assets/images/good-emo.png'),
  mid: require('@/assets/images/mid-emo.png'),
  bad: require('@/assets/images/bad-emo.png'),
};

// Emoji 到心情类型的映射
const getMoodType = (emoji: string): 'good' | 'mid' | 'bad' => {
  const goodEmojis = ['😊', '😃', '🥳', '🤗', '🧘'];
  const midEmojis = ['😐', '😴'];
  const badEmojis = ['😔', '😤'];

  if (goodEmojis.includes(emoji)) return 'good';
  if (midEmojis.includes(emoji)) return 'mid';
  if (badEmojis.includes(emoji)) return 'bad';

  return 'good'; // 默认返回好心情
};

const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const SCREEN_WIDTH = Dimensions.get('window').width;
const PADDING_H = 20;
const GAP = 12;
const CARD_PADDING = 16; // 卡片内边距
// Calculate cell width: Screen - Outer Padding - Card Padding - Gaps between columns
// 向下取整以避免因精度问题导致的换行
const CELL_WIDTH = Math.floor((SCREEN_WIDTH - (PADDING_H * 2) - (CARD_PADDING * 2) - (GAP * 6)) / 7);

export default function HomeScreen() {
  const { hasDailySession, moodHistory } = useApp();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const theme = Colors[colorScheme ?? 'light'];
  const router = useRouter();

  // 状态管理：当前显示的月份
  const [displayedDate, setDisplayedDate] = useState(new Date());

  // 气泡状态管理
  const [bubbleVisible, setBubbleVisible] = useState(false);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [selectedMoodType, setSelectedMoodType] = useState<string>('good');

  const today = new Date(); // 真实的今天
  const currentMonth = displayedDate.getMonth(); // 0-11
  const currentYear = displayedDate.getFullYear();
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDay = new Date(currentYear, currentMonth, 1).getDay();

  const changeMonth = (increment: number) => {
    const newDate = new Date(displayedDate);
    newDate.setMonth(newDate.getMonth() + increment);
    setDisplayedDate(newDate);
  };

  // 获取月份英文名
  const monthNames = ["January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];
  const monthName = monthNames[currentMonth];

  const calendarDays = [];
  for (let i = 0; i < firstDay; i++) {
    calendarDays.push(null);
  }
  for (let i = 1; i <= daysInMonth; i++) {
    calendarDays.push(i);
  }

  const handleDayPress = (day: number) => {
    const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const record = moodHistory[dateStr];

    if (record) {
      setSelectedDay(day);
      setSelectedMoodType(record.moodType);
      setBubbleVisible(true);
    }
  };

  const handleViewDetail = () => {
    setBubbleVisible(false);

    // 获取完整的记录传递给详情页
    const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(selectedDay).padStart(2, '0')}`;
    const record = moodHistory[dateStr];

    if (record) {
      router.push({
        pathname: '/moment-detail',
        params: {
          day: selectedDay,
          month: currentMonth + 1,
          year: currentYear,
          moodType: record.moodType,
          suggestionData: JSON.stringify(record.suggestion)
        }
      });
    }
  };

  return (
    <ThemedView style={styles.container}>
      {/* 装饰性背景球体 */}
      <View style={styles.decorativeCircle1} />
      <View style={styles.decorativeCircle2} />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        {/* 创意头部：左侧大标题 + 右侧装饰 */}
        <Animated.View entering={FadeInDown.duration(1000).springify()} style={styles.headerContainer}>
          <View>
            <ThemedText style={styles.yearText}>{currentYear}</ThemedText>
            <View style={styles.monthNavigation}>
              <TouchableOpacity onPress={() => changeMonth(-1)} hitSlop={10}>
                <Ionicons name="chevron-back" size={28} color={theme.text} style={{ marginRight: 4, opacity: 0.6 }} />
              </TouchableOpacity>
              <ThemedText style={styles.monthText}>{monthName}</ThemedText>
              <TouchableOpacity onPress={() => changeMonth(1)} hitSlop={10}>
                <Ionicons name="chevron-forward" size={28} color={theme.text} style={{ marginLeft: 4, opacity: 0.6 }} />
              </TouchableOpacity>
            </View>
            <ThemedText style={styles.subtitle}>Your emotional journey</ThemedText>
          </View>
          <View style={styles.headerIconWrapper}>
            <LinearGradient
              colors={['rgba(247, 187, 56, 0.3)', 'rgba(247, 187, 56, 0.05)']}
              style={styles.iconGradient}
            >
              <Ionicons name="sparkles" size={28} color={theme.tint} />
            </LinearGradient>
          </View>
        </Animated.View>

        {/* 玻璃拟态风格的日历容器 */}
        <Animated.View
          layout={Layout.springify()}
          entering={FadeInUp.delay(200).duration(800)}
          style={[styles.calendarCard, { backgroundColor: isDark ? 'rgba(30,30,32,0.6)' : 'rgba(255,255,255,0.7)' }]}
        >
          {/* 星期行 */}
          <View style={styles.weekRow}>
            {DAYS.map((day, index) => (
              <ThemedText key={index} style={styles.weekText}>{day}</ThemedText>
            ))}
          </View>

          {/* 日期网格 */}
          <View style={styles.grid}>
            {calendarDays.map((day, index) => {
              if (day === null) return <View key={`empty-${index}`} style={styles.cell} />;

              const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const record = moodHistory[dateStr];
              const hasMood = !!record;

              return (
                <TouchableOpacity
                  key={day}
                  activeOpacity={0.7}
                  onPress={() => handleDayPress(day)}
                  style={[
                    styles.cell,
                    hasMood ? styles.cellWithMood : null,
                  ]}
                >
                  {/* 有心情记录的日子的背景（包括今天） */}
                  {hasMood && (
                    <View style={[
                      StyleSheet.absoluteFillObject,
                      { backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.02)', borderRadius: 12 }
                    ]} />
                  )}

                  {hasMood ? (
                    // 有记录时：表情在上，日期在下
                    <>
                      <Animated.View entering={ZoomIn.springify()} style={styles.moodWrapperCentered}>
                        <Animated.Image
                          source={MOOD_IMAGES[record.moodType as 'good' | 'mid' | 'bad']}
                          style={styles.moodImage}
                          resizeMode="contain"
                        />
                      </Animated.View>
                      <ThemedText style={styles.dayTextSmall}>
                        {day}
                      </ThemedText>
                    </>
                  ) : (
                    // 无记录时：日期在上，底部有点
                    <>
                      <ThemedText style={styles.dayText}>
                        {day}
                      </ThemedText>
                      <View style={[styles.dot, { backgroundColor: theme.icon }]} />
                    </>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </Animated.View>

        {/* 底部统计卡片 (Mockup) - 增加页面的丰富度 */}
        <Animated.View entering={FadeInUp.delay(400).duration(800)} style={styles.statsContainer}>
          <View style={[styles.statCard, { backgroundColor: isDark ? '#2C2C2E' : '#FFF' }]}>
            <ThemedText style={styles.statValue}>12</ThemedText>
            <ThemedText style={styles.statLabel}>Days Recorded</ThemedText>
          </View>
          <View style={[styles.statCard, { backgroundColor: isDark ? '#2C2C2E' : '#FFF' }]}>
            <ThemedText style={styles.statValue}>🔥 5</ThemedText>
            <ThemedText style={styles.statLabel}>Current Streak</ThemedText>
          </View>
        </Animated.View>

      </ScrollView>

      {/* 气泡Modal */}
      <Modal
        visible={bubbleVisible}
        transparent
        animationType="none"
        onRequestClose={() => setBubbleVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setBubbleVisible(false)}
        >
          <Animated.View
            entering={SlideInUp.duration(500).springify()}
            style={[
              styles.bubbleContainer,
              { backgroundColor: isDark ? '#2C2C2E' : '#FFF' }
            ]}
          >
            <TouchableOpacity activeOpacity={1} style={{ width: '100%', alignItems: 'center' }}>
              {/* 心情图片 */}
              <View style={styles.bubbleImageWrapper}>
                <Animated.Image
                  entering={FadeIn.delay(200).duration(400)}
                  source={MOOD_IMAGES[selectedMoodType as 'good' | 'mid' | 'bad']}
                  style={styles.bubbleImage}
                  resizeMode="contain"
                />
              </View>

              {/* 日期显示 */}
              <ThemedText style={styles.bubbleDate}>
                {currentYear}年{currentMonth + 1}月{selectedDay}日
              </ThemedText>

              {/* 查看详情按钮 */}
              <TouchableOpacity
                style={styles.detailButton}
                onPress={handleViewDetail}
                activeOpacity={0.8}
              >
                <LinearGradient
                  colors={['#F7B731', '#E1A32A']}
                  style={styles.detailButtonGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                >
                  <ThemedText style={styles.detailButtonText}>查看详情</ThemedText>
                  <Ionicons name="arrow-forward" size={20} color="#FFF" />
                </LinearGradient>
              </TouchableOpacity>
            </TouchableOpacity>
          </Animated.View>
        </TouchableOpacity>
      </Modal>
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
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(247, 187, 56, 0.1)',
    top: -100,
    right: -50,
    transform: [{ scale: 1.2 }],
  },
  decorativeCircle2: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(247, 187, 56, 0.05)',
    top: 100,
    left: -80,
  },
  scrollContent: {
    paddingTop: 80,
    paddingHorizontal: PADDING_H,
    paddingBottom: 40,
  },
  headerContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 30,
    paddingHorizontal: 4,
  },
  monthNavigation: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  yearText: {
    fontSize: 16,
    fontWeight: '600',
    opacity: 0.5,
    marginBottom: 4,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  monthText: {
    fontSize: 42,
    fontWeight: '800',
    lineHeight: 48,
    letterSpacing: -1,
  },
  subtitle: {
    fontSize: 14,
    opacity: 0.4,
    marginTop: 4,
  },
  headerIconWrapper: {
    shadowColor: '#F7B731',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  iconGradient: {
    width: 56,
    height: 56,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  calendarCard: {
    borderRadius: 24,
    padding: 16,
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: 12,
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  weekText: {
    width: CELL_WIDTH,
    textAlign: 'center',
    fontSize: 10,
    fontWeight: '700',
    opacity: 0.3,
    textTransform: 'uppercase',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GAP,
    justifyContent: 'flex-start',
  },
  cell: {
    width: CELL_WIDTH,
    height: CELL_WIDTH * 1.3, // 保持长方形
    borderRadius: 14,
    // overflow: 'hidden', // 移除 overflow hidden 以允许表情超出
    alignItems: 'center',
    justifyContent: 'space-between', // 默认上下分布
    paddingVertical: 8,
  },
  cellWithMood: {
    justifyContent: 'center', // 有心情时居中分布
    gap: 2,
  },
  dayText: {
    fontSize: 15,
    fontWeight: '500',
  },
  dayTextSmall: {
    fontSize: 10,
    opacity: 0.6,
    fontWeight: '500',
  },
  moodWrapperCentered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  moodImage: {
    width: 28,
    height: 28,
  },
  emojiMain: {
    fontSize: 24,
    lineHeight: 28,
  },
  dot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    marginBottom: 8,
    opacity: 0.2,
  },
  statsContainer: {
    flexDirection: 'row',
    marginTop: 24,
    gap: 16,
  },
  statCard: {
    flex: 1,
    borderRadius: 20,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.03,
    shadowRadius: 10,
    elevation: 1,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    opacity: 0.5,
  },
  // 气泡样式
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  bubbleContainer: {
    width: SCREEN_WIDTH - 60,
    borderRadius: 32,
    padding: 40,
    alignItems: 'center',
    shadowColor: '#F7B731',
    shadowOffset: { width: 0, height: 15 },
    shadowOpacity: 0.25,
    shadowRadius: 30,
    elevation: 15,
  },
  bubbleImageWrapper: {
    width: 220,
    height: 220,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 30,
    backgroundColor: 'rgba(247, 187, 56, 0.05)',
    borderRadius: 110,
  },
  bubbleImage: {
    width: 200,
    height: 200,
  },
  bubbleDate: {
    fontSize: 18,
    fontWeight: '700',
    opacity: 0.8,
    marginBottom: 40,
    letterSpacing: 0.5,
  },
  detailButton: {
    width: '90%',
    borderRadius: 20,
    overflow: 'hidden',
    alignSelf: 'center',
  },
  detailButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    paddingHorizontal: 24,
    gap: 10,
  },
  detailButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
  },
});
