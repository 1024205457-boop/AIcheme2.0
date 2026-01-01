import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { FlatList, StyleSheet, TouchableOpacity, useColorScheme } from 'react-native';

const STEPS = [
    {
        id: 'mood',
        question: '现在的你，处于什么情绪中？',
        options: ['平静', '开心', '焦虑', '疲惫', '悲伤', '愤怒'],
        type: 'single',
    },
    {
        id: 'recent',
        question: '最近心情还好吗？',
        options: ['非常好', '还不错', '一般', '不太好', '很糟糕'],
        type: 'single',
    },
    {
        id: 'issues',
        question: '哪些问题正在影响你？',
        options: ['工作压力', '人际关系', '睡眠质量', '自我认同', '家庭琐事', '未来规划'],
        type: 'multiple',
    },
    {
        id: 'goal',
        question: '希望在这里获得什么？',
        options: ['解压放松', '缓解焦虑', '提升自信', '情绪管理', '自我探索'],
        type: 'multiple',
    },
];

export default function OnboardingScreen() {
    const [currentStepIndex, setCurrentStepIndex] = useState(0);
    const [answers, setAnswers] = useState<Record<string, any>>({});
    const { completeOnboarding } = useApp();
    const router = useRouter();
    const colorScheme = useColorScheme();
    const theme = Colors[colorScheme ?? 'light'];

    const currentStep = STEPS[currentStepIndex];

    const handleOptionSelect = (option: string) => {
        if (currentStep.type === 'single') {
            setAnswers({ ...answers, [currentStep.id]: option });
            setTimeout(goNext, 300);
        } else {
            const currentSelection = answers[currentStep.id] || [];
            const newSelection = currentSelection.includes(option)
                ? currentSelection.filter((item: string) => item !== option)
                : [...currentSelection, option];
            setAnswers({ ...answers, [currentStep.id]: newSelection });
        }
    };

    const goNext = () => {
        if (currentStepIndex < STEPS.length - 1) {
            setCurrentStepIndex(currentStepIndex + 1);
        } else {
            completeOnboarding();
            router.replace('/video-session');
        }
    };

    const goBack = () => {
        if (currentStepIndex > 0) {
            setCurrentStepIndex(currentStepIndex - 1);
        }
    };

    const renderOption = ({ item }: { item: string }) => {
        const isSelected = currentStep.type === 'single'
            ? answers[currentStep.id] === item
            : (answers[currentStep.id] || []).includes(item);

        return (
            <TouchableOpacity
                style={[
                    styles.optionButton,
                    { borderColor: theme.icon },
                    isSelected && { backgroundColor: theme.tint, borderColor: theme.tint }
                ]}
                onPress={() => handleOptionSelect(item)}
            >
                <ThemedText style={[styles.optionText, isSelected && { color: '#fff' }]}>
                    {item}
                </ThemedText>
            </TouchableOpacity>
        );
    };

    return (
        <ThemedView style={styles.container}>
            <TouchableOpacity onPress={goBack} disabled={currentStepIndex === 0} style={styles.backButton}>
                {currentStepIndex > 0 && <IconSymbol name="chevron.left" size={28} color={theme.icon} />}
            </TouchableOpacity>

            <ThemedView style={styles.content}>
                <ThemedText style={styles.progress}>
                    {currentStepIndex + 1} / {STEPS.length}
                </ThemedText>

                <ThemedText type="title" style={styles.question}>
                    {currentStep.question}
                </ThemedText>

                <FlatList
                    data={currentStep.options}
                    renderItem={renderOption}
                    keyExtractor={(item) => item}
                    contentContainerStyle={styles.optionsList}
                />

                {currentStep.type === 'multiple' && (
                    <TouchableOpacity
                        style={[styles.nextButton, { backgroundColor: theme.tint }]}
                        onPress={goNext}
                    >
                        <ThemedText style={styles.nextButtonText}>下一步</ThemedText>
                    </TouchableOpacity>
                )}
            </ThemedView>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingTop: 60,
        paddingHorizontal: 20,
    },
    backButton: {
        height: 40,
        width: 40,
        justifyContent: 'center',
        marginBottom: 20,
    },
    content: {
        flex: 1,
    },
    progress: {
        fontSize: 14,
        opacity: 0.5,
        marginBottom: 20,
    },
    question: {
        fontSize: 28,
        marginBottom: 40,
        lineHeight: 36,
    },
    optionsList: {
        gap: 15,
    },
    optionButton: {
        paddingVertical: 15,
        paddingHorizontal: 20,
        borderRadius: 12,
        borderWidth: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    optionText: {
        fontSize: 18,
    },
    nextButton: {
        marginTop: 30,
        height: 50,
        borderRadius: 25,
        justifyContent: 'center',
        alignItems: 'center',
    },
    nextButtonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: '600',
    },
});
