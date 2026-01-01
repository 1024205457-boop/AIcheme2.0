import { ThemedText } from '@/components/themed-text';
import { useApp } from '@/context/AppContext';
import { videoService } from '@/services/video';
import { BlurView } from 'expo-blur';
import { CameraView, useCameraPermissions, useMicrophonePermissions } from 'expo-camera';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, TouchableWithoutFeedback, View } from 'react-native';

interface ConversationRecord {
    question: string;
    answer: string;
    layer: number;
    voiceEmotion: {
        angry: number;
        sad: number;
        neutral: number;
        happy: number;
    };
    faceEmotion: {
        angry: number;
        disgust: number;
        fear: number;
        happy: number;
        sad: number;
        surprise: number;
        neutral: number;
    };
}

export default function VideoSessionScreen() {
    const [cameraPermission, requestCameraPermission] = useCameraPermissions();
    const [microphonePermission, requestMicrophonePermission] = useMicrophonePermissions();

    const [currentQuestion, setCurrentQuestion] = useState<string>('');
    const [currentLayer, setCurrentLayer] = useState<number>(0);
    const [isRecording, setIsRecording] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [conversationHistory, setConversationHistory] = useState<ConversationRecord[]>([]);
    const [showResultModal, setShowResultModal] = useState(false);
    const [showSkipModal, setShowSkipModal] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const scaleAnim = useRef(new Animated.Value(1)).current;
    const overlayOpacity = useRef(new Animated.Value(0)).current;
    const modalOpacity = useRef(new Animated.Value(0)).current;
    const modalScale = useRef(new Animated.Value(0.9)).current;
    const bounceAnim = useRef(new Animated.Value(0)).current;
    const cameraRef = useRef<CameraView>(null);
    const recordingRef = useRef<any>(null);
    const isInitialized = useRef(false);
    const recordingStartTime = useRef<number>(0);

    const { completeDailySession, token } = useApp();
    const router = useRouter();

    // 请求权限
    useEffect(() => {
        const requestPermissions = async () => {
            if (!cameraPermission?.granted) {
                await requestCameraPermission();
            }
            if (!microphonePermission?.granted) {
                await requestMicrophonePermission();
            }
        };
        requestPermissions();
    }, []);

    // 初始化：获取第一个问题
    useEffect(() => {
        if (cameraPermission?.granted && microphonePermission?.granted && !currentQuestion) {
            initializeSession();
        }
    }, [cameraPermission, microphonePermission]);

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

    const initializeSession = async () => {
        // 防止重复初始化
        if (isInitialized.current) {
            return;
        }
        isInitialized.current = true;

        try {
            if (!token) {
                setError('未找到认证令牌');
                return;
            }

            const response = await videoService.getInitialQuestion('晴天', token);
            if (response.success && response.data) {
                setCurrentQuestion(response.data.question);
                setCurrentLayer(response.data.layer);
                // 获取问题后自动开始录制
                startRecording();
            }
        } catch (err) {
            console.error('获取初始问题失败:', err);
            setError(err instanceof Error ? err.message : '获取问题失败');
            isInitialized.current = false; // 失败时重置，允许重试
        }
    };

    const startRecording = async () => {
        try {
            if (!cameraRef.current) return;

            // 确保之前的录制已经停止
            if (isRecording && recordingRef.current) {
                try {
                    cameraRef.current.stopRecording();
                    // 等待之前的录制 promise 完成
                    await recordingRef.current;
                } catch (e) {
                    console.log('停止之前的录制:', e);
                }
                // 清空引用
                recordingRef.current = null;
                // 等待一小段时间确保停止完成
                await new Promise(resolve => setTimeout(resolve, 300));
            }

            // 先启动录制，再设置状态
            // 不要 await，直接保存 promise
            recordingRef.current = cameraRef.current.recordAsync({
                maxDuration: 120, // 最长2分钟
            });

            // 等待一小段时间确保录制已经真正开始
            await new Promise(resolve => setTimeout(resolve, 500));

            // 录制开始后再设置状态和记录开始时间
            setIsRecording(true);
            recordingStartTime.current = Date.now();

            console.log('录制已开始');
        } catch (err) {
            console.error('开始录制失败:', err);
            setError('录制失败，请重试');
            setIsRecording(false);
            recordingRef.current = null;
        }
    };

    const stopRecording = async () => {
        try {
            if (!cameraRef.current || !recordingRef.current) return;

            // 先停止录制
            cameraRef.current.stopRecording();

            // 等待录制完成并获取视频
            const video = await recordingRef.current;

            // 清空引用
            recordingRef.current = null;

            if (video && video.uri) {
                await processVideo(video.uri);
            }
        } catch (err) {
            console.error('停止录制失败:', err);
            setError('停止录制失败');
            recordingRef.current = null;
        }
    };

    const processVideo = async (videoUri: string) => {
        if (!token) {
            setError('未找到认证令牌');
            return;
        }

        setIsProcessing(true);
        setIsRecording(false);

        console.log('开始处理视频，URI:', videoUri);

        try {
            // 确保 URI 格式正确
            // React Native 中视频 URI 通常是 file:// 格式
            const normalizedUri = videoUri.startsWith('file://') ? videoUri : `file://${videoUri}`;
            console.log('标准化后的 URI:', normalizedUri);

            // 串行调用两个视频处理API（避免同时读取同一文件的并发问题）
            console.log('开始视频转录...');
            const transcribeResult = await videoService.transcribeVideo(normalizedUri, token);
            console.log('视频转录完成:', transcribeResult.success);

            if (!transcribeResult.success) {
                throw new Error('视频转录失败');
            }

            console.log('开始情绪分析...');
            const emotionResult = await videoService.analyzeVideoEmotion(normalizedUri, token);
            console.log('情绪分析完成:', emotionResult.success);

            if (!emotionResult.success) {
                throw new Error('情绪分析失败');
            }

            // 保存对话记录
            const record: ConversationRecord = {
                question: currentQuestion,
                answer: transcribeResult.data.transcription,
                layer: currentLayer,
                voiceEmotion: transcribeResult.data.emotion,
                faceEmotion: emotionResult.data.emotion_stats,
            };

            setConversationHistory(prev => [...prev, record]);

            // 如果还没有完成3个问题，获取下一个问题
            if (currentLayer < 3) {
                await getNextQuestion(transcribeResult.data.transcription);
            } else {
                // 完成所有问题，显示结果
                setIsProcessing(false);
                setShowResultModal(true);
            }
        } catch (err) {
            console.error('处理视频失败:', err);
            setError(err instanceof Error ? err.message : '处理失败');
            setIsProcessing(false);
            // 错误时直接结束会话
            setTimeout(() => {
                completeDailySession();
                router.replace('/(tabs)');
            }, 2000);
        }
    };

    const getNextQuestion = async (userResponse: string) => {
        try {
            if (!token) return;

            const response = await videoService.getFollowUpQuestion(
                currentQuestion,
                userResponse,
                currentLayer,
                token
            );

            if (response.success && response.data) {
                if (response.data.finished || !response.data.question) {
                    // 对话结束
                    setIsProcessing(false);
                    setShowResultModal(true);
                } else {
                    // 设置下一个问题
                    setCurrentQuestion(response.data.question);
                    setCurrentLayer(response.data.layer || currentLayer + 1);
                    setIsProcessing(false);
                    // 自动开始录制下一个问题
                    startRecording();
                }
            }
        } catch (err) {
            console.error('获取下一个问题失败:', err);
            setError(err instanceof Error ? err.message : '获取问题失败');
            setIsProcessing(false);
        }
    };

    const handlePress = async () => {
        if (isProcessing || !isRecording) return;

        // 确保录制引用存在
        if (!recordingRef.current) {
            console.log('录制还未就绪，请稍候');
            return;
        }

        // 检查最小录制时长（至少2秒）
        const recordingDuration = Date.now() - recordingStartTime.current;
        const MIN_RECORDING_DURATION = 2000; // 2秒

        if (recordingDuration < MIN_RECORDING_DURATION) {
            console.log(`录制时间太短（${recordingDuration}ms），至少需要2秒`);
            // 提示用户需要至少录制2秒
            // 这里可以加一个Toast提示，暂时只在console输出
            return;
        }

        console.log('停止录制，录制时长:', recordingDuration, 'ms');
        // 停止录制并开始处理
        await stopRecording();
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
        closeSkipModal(() => {
            completeDailySession();
            router.replace('/(tabs)');
        });
    };

    const closeSkipModal = (callback?: () => void) => {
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

    const closeResultModal = () => {
        setShowResultModal(false);
        completeDailySession();
        router.replace('/(tabs)');
    };

    const getDominantEmotion = (emotions: any) => {
        const entries = Object.entries(emotions) as [string, number][];
        const sorted = entries.sort((a, b) => b[1] - a[1]);
        return sorted[0]?.[0] || 'neutral';
    };

    const getEmotionLabel = (emotion: string) => {
        const labels: { [key: string]: string } = {
            angry: '愤怒',
            sad: '悲伤',
            neutral: '平静',
            happy: '快乐',
            disgust: '厌恶',
            fear: '恐惧',
            surprise: '惊讶',
        };
        return labels[emotion] || emotion;
    };

    if (!cameraPermission || !microphonePermission) {
        return <View />;
    }

    if (!cameraPermission.granted || !microphonePermission.granted) {
        return (
            <View style={styles.container}>
                <Text style={{ textAlign: 'center', marginTop: 100, color: '#333' }}>
                    需要摄像头和麦克风权限来体验完整功能
                </Text>
                <TouchableWithoutFeedback onPress={() => {
                    requestCameraPermission();
                    requestMicrophonePermission();
                }}>
                    <View style={{ padding: 20, backgroundColor: '#4A90E2', marginTop: 20, alignSelf: 'center', borderRadius: 10 }}>
                        <Text style={{ color: '#fff' }}>授权权限</Text>
                    </View>
                </TouchableWithoutFeedback>
            </View>
        );
    }

    if (error) {
        return (
            <View style={styles.container}>
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }}>
                    <Text style={{ color: '#E74C3C', fontSize: 18, textAlign: 'center', marginBottom: 20 }}>
                        {error}
                    </Text>
                    <TouchableOpacity
                        onPress={() => {
                            completeDailySession();
                            router.replace('/(tabs)');
                        }}
                        style={{ backgroundColor: '#4A90E2', padding: 15, borderRadius: 10 }}
                    >
                        <Text style={{ color: '#fff' }}>返回首页</Text>
                    </TouchableOpacity>
                </View>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <CameraView ref={cameraRef} style={styles.camera} facing="front" mode="video">
                <View style={styles.overlay}>
                    <TouchableOpacity style={styles.skipButton} onPress={handleSkip}>
                        <ThemedText style={styles.skipText}>跳过</ThemedText>
                    </TouchableOpacity>

                    {/* Top Toast */}
                    {currentQuestion && (
                        <View style={styles.toastContainer}>
                            <View style={styles.toast}>
                                <ThemedText style={styles.toastText}>
                                    {currentQuestion}
                                </ThemedText>
                                <ThemedText style={styles.progressText}>
                                    {currentLayer}/3
                                </ThemedText>
                            </View>
                        </View>
                    )}

                    {/* Processing Indicator */}
                    {isProcessing && (
                        <View style={styles.processingContainer}>
                            <ActivityIndicator size="large" color="#fff" />
                            <ThemedText style={styles.processingText}>正在处理视频...</ThemedText>
                        </View>
                    )}

                    {/* Bottom Crystal Ball */}
                    {!isProcessing && (
                        <View style={styles.bottomContainer}>
                            <TouchableWithoutFeedback
                                onPress={handlePress}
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
                                    {isRecording && <ThemedText style={styles.hintText}>点击结束回答</ThemedText>}
                                </View>
                            </TouchableWithoutFeedback>

                            {/* Listening Text */}
                            {isRecording && (
                                <Animated.View
                                    style={[
                                        styles.listeningContainer,
                                        {
                                            transform: [{ translateY: bounceAnim }],
                                        },
                                    ]}
                                >
                                    <ThemedText style={styles.listeningText}>正在聆听...</ThemedText>
                                </Animated.View>
                            )}
                        </View>
                    )}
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

            {/* Skip Modal */}
            <Modal
                transparent
                visible={showSkipModal}
                animationType="none"
                onRequestClose={() => closeSkipModal()}
            >
                <View style={styles.modalOverlay}>
                    <TouchableWithoutFeedback onPress={() => closeSkipModal()}>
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
                                    onPress={() => closeSkipModal()}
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

            {/* Result Modal */}
            <Modal
                transparent
                visible={showResultModal}
                animationType="fade"
                onRequestClose={closeResultModal}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.resultModalContent}>
                        <BlurView intensity={30} tint="light" style={StyleSheet.absoluteFill} />
                        <ScrollView style={styles.resultScrollView}>
                            <View style={styles.resultInner}>
                                <ThemedText style={styles.resultTitle}>会话总结</ThemedText>

                                {conversationHistory.map((record, index) => (
                                    <View key={index} style={styles.conversationBlock}>
                                        <ThemedText style={styles.conversationLayer}>第 {record.layer} 层问题</ThemedText>
                                        <View style={styles.conversationItem}>
                                            <ThemedText style={styles.conversationLabel}>问题：</ThemedText>
                                            <ThemedText style={styles.conversationText}>{record.question}</ThemedText>
                                        </View>
                                        <View style={styles.conversationItem}>
                                            <ThemedText style={styles.conversationLabel}>回答：</ThemedText>
                                            <ThemedText style={styles.conversationText}>{record.answer}</ThemedText>
                                        </View>

                                        <View style={styles.emotionSection}>
                                            <ThemedText style={styles.emotionSectionTitle}>语音情绪分析</ThemedText>
                                            <View style={styles.emotionGrid}>
                                                {Object.entries(record.voiceEmotion).map(([emotion, value]) => (
                                                    <View key={emotion} style={styles.emotionItem}>
                                                        <ThemedText style={styles.emotionName}>{getEmotionLabel(emotion)}</ThemedText>
                                                        <ThemedText style={styles.emotionValue}>{(value * 100).toFixed(1)}%</ThemedText>
                                                    </View>
                                                ))}
                                            </View>
                                        </View>

                                        <View style={styles.emotionSection}>
                                            <ThemedText style={styles.emotionSectionTitle}>面部情绪统计</ThemedText>
                                            <View style={styles.emotionGrid}>
                                                {Object.entries(record.faceEmotion).map(([emotion, count]) => (
                                                    <View key={emotion} style={styles.emotionItem}>
                                                        <ThemedText style={styles.emotionName}>{getEmotionLabel(emotion)}</ThemedText>
                                                        <ThemedText style={styles.emotionValue}>{count} 次</ThemedText>
                                                    </View>
                                                ))}
                                            </View>
                                        </View>
                                    </View>
                                ))}

                                <TouchableOpacity
                                    style={styles.closeResultButton}
                                    onPress={closeResultModal}
                                >
                                    <LinearGradient
                                        colors={['#4A90E2', '#357ABD']}
                                        style={StyleSheet.absoluteFill}
                                        start={{ x: 0, y: 0 }}
                                        end={{ x: 1, y: 0 }}
                                    />
                                    <Text style={styles.closeResultButtonText}>完成</Text>
                                </TouchableOpacity>
                            </View>
                        </ScrollView>
                    </View>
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
    processingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    processingText: {
        color: '#fff',
        fontSize: 16,
        marginTop: 15,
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
        top: 60,
        right: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        paddingVertical: 10,
        paddingHorizontal: 18,
        borderRadius: 25,
        zIndex: 100,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.3)',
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
    },
    resultModalContent: {
        width: '90%',
        maxHeight: '80%',
        borderRadius: 24,
        overflow: 'hidden',
        backgroundColor: 'rgba(255,255,255,0.95)',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.3,
        shadowRadius: 20,
        elevation: 15,
    },
    resultScrollView: {
        flex: 1,
    },
    resultInner: {
        padding: 24,
    },
    resultTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 20,
        color: '#333',
        textAlign: 'center',
    },
    conversationBlock: {
        marginBottom: 24,
        padding: 16,
        backgroundColor: 'rgba(240,240,240,0.5)',
        borderRadius: 16,
    },
    conversationLayer: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#4A90E2',
        marginBottom: 12,
    },
    conversationItem: {
        marginBottom: 12,
    },
    conversationLabel: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#555',
        marginBottom: 4,
    },
    conversationText: {
        fontSize: 14,
        color: '#333',
        lineHeight: 20,
    },
    emotionSection: {
        marginTop: 12,
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: 'rgba(0,0,0,0.1)',
    },
    emotionSectionTitle: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#555',
        marginBottom: 8,
    },
    emotionGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    emotionItem: {
        backgroundColor: '#fff',
        padding: 8,
        borderRadius: 8,
        minWidth: 80,
        alignItems: 'center',
    },
    emotionName: {
        fontSize: 12,
        color: '#666',
        marginBottom: 2,
    },
    emotionValue: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#4A90E2',
    },
    closeResultButton: {
        marginTop: 20,
        paddingVertical: 14,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
    },
    closeResultButtonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
        zIndex: 1,
    },
});
