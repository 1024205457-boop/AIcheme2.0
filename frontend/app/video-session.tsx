import { ThemedText } from '@/components/themed-text';
import { useApp } from '@/context/AppContext';
import { BlurView } from 'expo-blur';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Modal, StyleSheet, Text, TouchableOpacity, TouchableWithoutFeedback, View } from 'react-native';

const QUESTIONS = [
    "今天发生的最让你开心的小事是什么？",
    "此时此刻，你感受到身体哪里最紧绷？",
    "对明天的自己说一句鼓励的话吧。"
];

export default function VideoSessionScreen() {
    const [permission, requestPermission] = useCameraPermissions();
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [isPressing, setIsPressing] = useState(false);
    const [showSkipModal, setShowSkipModal] = useState(false);

    const scaleAnim = useRef(new Animated.Value(1)).current;
    const overlayOpacity = useRef(new Animated.Value(0)).current;
    const modalOpacity = useRef(new Animated.Value(0)).current;
    const modalScale = useRef(new Animated.Value(0.9)).current;
    const bounceAnim = useRef(new Animated.Value(0)).current;

    const { completeDailySession } = useApp();
    const router = useRouter();

    // 请求权限
    useEffect(() => {
        if (!permission?.granted) {
            requestPermission();
        }
    }, []);

    // 跳动动画
    useEffect(() => {
        const bounceAnimation = Animated.loop(
            Animated.sequence([
                Animated.timing(bounceAnim, {
                    toValue: -10,
                    duration: 600,
                    useNativeDriver: true,
                }),
                Animated.timing(bounceAnim, {
                    toValue: 0,
                    duration: 600,
                    useNativeDriver: true,
                }),
            ])
        );
        bounceAnimation.start();

        return () => bounceAnimation.stop();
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

    const goToNextStep = () => {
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
    };

    const handleCompletion = () => {
        // 先让白屏保持一下
        setTimeout(() => {
            goToNextStep();
        }, 500);
    };

    const handleSkip = () => {
        setShowSkipModal(true);
        Animated.parallel([
            Animated.timing(modalOpacity, {
                toValue: 1,
                duration: 200,
                useNativeDriver: true,
            }),
            Animated.spring(modalScale, {
                toValue: 1,
                friction: 8,
                tension: 40,
                useNativeDriver: true,
            })
        ]).start();
    };

    const confirmSkip = () => {
        closeModal(() => {
            completeDailySession();
            router.replace('/(tabs)');
        });
    };

    const closeModal = (callback?: () => void) => {
        Animated.parallel([
            Animated.timing(modalOpacity, {
                toValue: 0,
                duration: 150,
                useNativeDriver: true,
            }),
            Animated.timing(modalScale, {
                toValue: 0.9,
                duration: 150,
                useNativeDriver: true,
            })
        ]).start(() => {
            setShowSkipModal(false);
            if (callback) callback();
        });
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
                    <TouchableOpacity style={styles.skipButton} onPress={handleSkip}>
                        <ThemedText style={styles.skipText}>跳过</ThemedText>
                    </TouchableOpacity>

                    {/* Top Toast */}
                    <View style={styles.toastContainer}>
                        <View style={styles.toast}>
                            <ThemedText style={styles.toastText}>
                                {QUESTIONS[currentQuestionIndex]}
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
                                {!isPressing && <ThemedText style={styles.hintText}>长按结束回答</ThemedText>}
                            </View>
                        </TouchableWithoutFeedback>

                        {/* Listening Text */}
                        <Animated.View
                            style={[
                                styles.listeningContainer,
                                {
                                    transform: [{ translateY: bounceAnim }],
                                },
                            ]}
                        >
                            <ThemedText style={styles.listeningText}>Listening...</ThemedText>
                        </Animated.View>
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

            {/* Custom Modal */}
            <Modal
                transparent
                visible={showSkipModal}
                animationType="none"
                onRequestClose={() => closeModal()}
            >
                <View style={styles.modalOverlay}>
                    <TouchableWithoutFeedback onPress={() => closeModal()}>
                        <View style={styles.modalBackdrop} />
                    </TouchableWithoutFeedback>
                    <Animated.View
                        style={[
                            styles.modalContent,
                            {
                                opacity: modalOpacity,
                                transform: [{ scale: modalScale }]
                            }
                        ]}
                    >
                        <BlurView intensity={20} tint="light" style={StyleSheet.absoluteFill} />
                        <View style={styles.modalInner}>
                            <ThemedText style={styles.modalTitle}>跳过本次练习</ThemedText>
                            <ThemedText style={styles.modalMessage}>确定要跳过本次练习吗？这将直接结束当前的视频环节。</ThemedText>

                            <View style={styles.modalButtons}>
                                <TouchableOpacity
                                    style={[styles.modalButton, styles.cancelButton]}
                                    onPress={() => closeModal()}
                                >
                                    <Text style={styles.cancelButtonText}>取消</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.modalButton, styles.confirmButton]}
                                    onPress={confirmSkip}
                                >
                                    <LinearGradient
                                        colors={['#FF6B6B', '#EE5253']}
                                        style={StyleSheet.absoluteFill}
                                        start={{ x: 0, y: 0 }}
                                        end={{ x: 1, y: 0 }}
                                    />
                                    <Text style={styles.confirmButtonText}>确定跳过</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </Animated.View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        borderWidth: 0,
        borderColor: '#fff',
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
    },
    skipButton: {
        position: 'absolute',
        bottom: 60,
        right: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        paddingVertical: 10,
        paddingHorizontal: 18,
        borderRadius: 25,
        zIndex: 100,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.3)',
        backdropFilter: 'blur(10px)', // Note: This property might not work on all native platforms directly without extra config, but keeps the intent for modern glassmorphism. On RN native, opacity and blur view are often used. Given constraints, we use semi-transparent bg + border.
    },
    skipText: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '600',
        letterSpacing: 0.5,
    },
    modalOverlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    modalBackdrop: {
        ...StyleSheet.absoluteFillObject,
    },
    modalContent: {
        width: '80%',
        maxWidth: 320,
        borderRadius: 24,
        overflow: 'hidden',
        backgroundColor: 'rgba(255,255,255,0.9)',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.25,
        shadowRadius: 20,
        elevation: 10,
    },
    modalInner: {
        padding: 24,
        alignItems: 'center',
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        marginBottom: 12,
        color: '#333',
    },
    modalMessage: {
        fontSize: 16,
        color: '#666',
        textAlign: 'center',
        marginBottom: 24,
        lineHeight: 22,
    },
    modalButtons: {
        flexDirection: 'row',
        gap: 12,
        width: '100%',
    },
    modalButton: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
    },
    cancelButton: {
        backgroundColor: '#f0f0f0',
    },
    cancelButtonText: {
        color: '#666',
        fontSize: 16,
        fontWeight: '600',
    },
    confirmButton: {
        // Gradient background handles styling
    },
    confirmButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
        zIndex: 1,
    },
    listeningContainer: {
        marginTop: 60,
        alignItems: 'center',
    },
    listeningText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
        textAlign: 'center',
        textShadowColor: 'rgba(0,0,0,0.5)',
        textShadowOffset: { width: 1, height: 1 },
        textShadowRadius: 3,
    }
});
