import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { Alert, ScrollView, StyleSheet, TouchableOpacity, useColorScheme, View } from 'react-native';

const DAYS = ['日', '一', '二', '三', '四', '五', '六'];

export default function HomeScreen() {
  const { hasDailySession } = useApp();
  const colorScheme = useColorScheme();
  const theme = Colors[colorScheme ?? 'light'];

  const today = new Date();
  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDay = new Date(currentYear, currentMonth, 1).getDay();

  const calendarDays = [];
  // Add empty slots for days before the first day of the month
  for (let i = 0; i < firstDay; i++) {
    calendarDays.push(null);
  }
  // Add days of the month
  for (let i = 1; i <= daysInMonth; i++) {
    calendarDays.push(i);
  }

  // Mock data for past moods
  const moodHistory: Record<number, string> = {
    1: '😊',
    3: '😐',
    5: '😔',
    10: '😃',
    15: '🥳',
    20: '😤',
  };

  const handleDayPress = (day: number) => {
    const isToday = day === today.getDate();
    const mood = isToday && hasDailySession ? '🧘' : moodHistory[day];

    if (mood) {
      Alert.alert('心情详情', `这一天的心情: ${mood}\n\n记录了很多想法...`);
    } else {
      Alert.alert('无记录', '这一天没有记录心情。');
    }
  };

  return (
    <ThemedView style={styles.container}>
      <ThemedView style={styles.header}>
        <ThemedText type="title">{currentYear}年 {currentMonth + 1}月</ThemedText>
        <ThemedText style={styles.subtitle}>记录你的每一个情绪瞬间</ThemedText>
      </ThemedView>

      <ScrollView contentContainerStyle={styles.calendarContainer}>
        <View style={styles.weekDays}>
          {DAYS.map((day, index) => (
            <ThemedText key={index} style={styles.weekDayText}>{day}</ThemedText>
          ))}
        </View>

        <View style={styles.daysGrid}>
          {calendarDays.map((day, index) => {
            if (day === null) {
              return <View key={`empty-${index}`} style={styles.dayCell} />;
            }

            const isToday = day === today.getDate();
            const mood = (isToday && hasDailySession) ? '🧘' : moodHistory[day];

            return (
              <TouchableOpacity
                key={day}
                style={[
                  styles.dayCell,
                  isToday && { borderColor: theme.tint, borderWidth: 1 }
                ]}
                onPress={() => handleDayPress(day)}
              >
                <ThemedText style={[styles.dayText, isToday && { color: theme.tint, fontWeight: 'bold' }]}>
                  {day}
                </ThemedText>
                {mood && <ThemedText style={styles.moodEmoji}>{mood}</ThemedText>}
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 60,
    paddingHorizontal: 20,
  },
  header: {
    marginBottom: 30,
  },
  subtitle: {
    opacity: 0.6,
    marginTop: 5,
  },
  calendarContainer: {
    paddingBottom: 20,
  },
  weekDays: {
    flexDirection: 'row',
    marginBottom: 10,
    justifyContent: 'space-around',
  },
  weekDayText: {
    width: 40,
    textAlign: 'center',
    opacity: 0.5,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    // justifyContent: 'space-between',
  },
  dayCell: {
    width: '14.28%', // 100% / 7
    aspectRatio: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
    marginBottom: 5,
  },
  dayText: {
    fontSize: 16,
  },
  moodEmoji: {
    fontSize: 18,
    marginTop: 2,
  },
});
