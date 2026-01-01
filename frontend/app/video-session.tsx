import { ThemedText } from '@/components/themed-text';
import { useApp } from '@/context/AppContext';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, TouchableWithoutFeedback, View } from 'react-native';

const QUESTIONS = [
    "今天发生的最让你开心的小事是什么？",
    "此时此刻，你感受到身体哪里最紧绷？",
    "对明天的自己说一句鼓励的话吧。"
];

export default function VideoSessionScreen() {
    const [permission, requestPermission] = useCameraPermissions();
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [isPressing, setIsPressing] = useState(false);

    const scaleAnim = useRef(new Animated.Value(1)).current;
    const overlayOpacity = useRef(new Animated.Value(0)).current;

    const { completeDailySession } = useApp();
    const router = useRouter();

    // 请求权限
    useEffect(() => {
        if (!permission?.granted) {
            requestPermission();
        }
    }, []);

    const handlePressIn = () => {
        setIsPressing(true);
        Animated.parallel([
            Animated.timing(scaleAnim, {
                toValue: 20, // 放大填满屏幕
                duration: 2000,
                useNativeDriver: true,
            }),
            Animated.timing(overlayOpacity, {
                toValue: 1,
                duration: 2000,
                useNativeDriver: true,
            }),
        ]).start(({ finished }) => {
            if (finished) {
                // 动画完成，进入下一题或结束
                handleCompletion();
            }
        });
    };

    const handlePressOut = () => {
        // 如果动画还在进行中（即未完成），则恢复原状
        if (isPressing) {
            setIsPressing(false);
            Animated.parallel([
                Animated.timing(scaleAnim, {
                    toValue: 1,
                    duration: 300,
                    useNativeDriver: true,
                }),
                Animated.timing(overlayOpacity, {
                    toValue: 0,
                    duration: 300,
                    useNativeDriver: true,
                }),
            ]).start();
        }
    };

    const handleCompletion = () => {
        // 先让白屏保持一下
        setTimeout(() => {
            if (currentQuestionIndex < QUESTIONS.length - 1) {
                // 还有下一题
                // 重置状态
                setIsPressing(false);
                scaleAnim.setValue(1);
                overlayOpacity.setValue(0);
                setCurrentQuestionIndex(prev => prev + 1);
            } else {
                // 全部完成
                completeDailySession();
                router.replace('/(tabs)');
            }
        }, 500);
    };

    if (!permission) {
        return <View />;
    }

    if (!permission.granted) {
        return (
            <View style={styles.container}>
                <Text style={{ textAlign: 'center', marginTop: 100 }}>需要摄像头权限来体验完整功能</Text>
                <TouchableWithoutFeedback onPress={requestPermission}>
                    <View style={{ padding: 20, backgroundColor: '#ddd', marginTop: 20, alignSelf: 'center' }}>
                        <Text>授权摄像头</Text>
                    </View>
                </TouchableWithoutFeedback>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <CameraView style={styles.camera} facing="front">
                <View style={styles.overlay}>
                    {/* Top Toast */}
                    <View style={styles.toastContainer}>
                        <View style={styles.toast}>
                            <ThemedText style={styles.toastText}>
                                AI: {QUESTIONS[currentQuestionIndex]}
                            </ThemedText>
                            <ThemedText style={styles.progressText}>
                                {currentQuestionIndex + 1}/{QUESTIONS.length}
                            </ThemedText>
                        </View>
                    </View>

                    {/* Bottom Crystal Ball */}
                    <View style={styles.bottomContainer}>
                        <TouchableWithoutFeedback
                            onPressIn={handlePressIn}
                            onPressOut={handlePressOut}
                        >
                            <View style={styles.crystalBallContainer}>
                                <Animated.View
                                    style={[
                                        styles.crystalBall,
                                        {
                                            transform: [{ scale: scaleAnim }],
                                        },
                                    ]}
                                >
                                    <LinearGradient
                                        colors={['rgba(255,255,255,0.8)', 'rgba(200,230,255,0.4)']}
                                        style={styles.gradientBall}
                                    />
                                </Animated.View>
                                {!isPressing && <ThemedText style={styles.hintText}>长按回答</ThemedText>}
                            </View>
                        </TouchableWithoutFeedback>
                    </View>
                </View>
            </CameraView>

            {/* Full screen white overlay for transition */}
            <Animated.View
                style={[
                    styles.fullScreenOverlay,
                    { opacity: overlayOpacity }
                ]}
                pointerEvents="none"
            >
                <LinearGradient
                    colors={['#fff', '#e6f0ff']}
                    style={styles.fullScreenGradient}
                />
            </Animated.View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    camera: {
        flex: 1,
    },
    overlay: {
        flex: 1,
        justifyContent: 'space-between',
        paddingVertical: 60,
        height: '100%',
    },
    toastContainer: {
        alignItems: 'center',
        paddingHorizontal: 20,
    },
    toast: {
        backgroundColor: 'rgba(0,0,0,0.6)',
        paddingVertical: 15,
        paddingHorizontal: 25,
        borderRadius: 30,
        alignItems: 'center',
    },
    toastText: {
        color: '#fff',
        fontSize: 16,
        textAlign: 'center',
        marginBottom: 5,
    },
    progressText: {
        color: 'rgba(255,255,255,0.6)',
        fontSize: 12,
    },
    bottomContainer: {
        alignItems: 'center',
        marginBottom: 40,
    },
    crystalBallContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        width: 100,
        height: 100,
    },
    crystalBall: {
        width: 80,
        height: 80,
        borderRadius: 40,
        overflow: 'hidden',
    },
    gradientBall: {
        flex: 1,
    },
    hintText: {
        position: 'absolute',
        bottom: -30,
        color: 'white',
        fontSize: 14,
        fontWeight: '600',
        textShadowColor: 'rgba(0,0,0,0.5)',
        textShadowOffset: { width: 1, height: 1 },
        textShadowRadius: 3,
    },
    fullScreenOverlay: {
        ...StyleSheet.absoluteFillObject,
        zIndex: 100,
    },
    fullScreenGradient: {
        flex: 1,
    }
});
