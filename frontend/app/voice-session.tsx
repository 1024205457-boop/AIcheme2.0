import { ThemedText } from '@/components/themed-text';
import { useApp } from '@/context/AppContext';
import { voiceService } from '@/services/voice';
import { BlurView } from 'expo-blur';
import { Audio } from 'expo-av';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Modal, Platform, StyleSheet, Text, TouchableOpacity, TouchableWithoutFeedback, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface ConversationRecord {
    question: string;
    answer: string;
    layer: number;
    voiceEmotion: string;
}

export default function VoiceSessionScreen() {
    const [permissionResponse, requestPermission] = Audio.usePermissions();

    const [currentQuestion, setCurrentQuestion] = useState<string>('');
    const [currentLayer, setCurrentLayer] = useState<number>(0);
    const [isRecording, setIsRecording] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [conversationHistory, setConversationHistory] = useState<ConversationRecord[]>([]);
    const [showSkipModal, setShowSkipModal] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [warning, setWarning] = useState<string | null>(null);

    const scaleAnim = useRef(new Animated.Value(1)).current;
    const pulseAnim = useRef(new Animated.Value(1)).current;
    const modalOpacity = useRef(new Animated.Value(0)).current;
    const modalScale = useRef(new Animated.Value(0.9)).current;
    const bounceAnim = useRef(new Animated.Value(0)).current;
    const recordingRef = useRef<Audio.Recording | null>(null);
    const isInitialized = useRef(false);
    const recordingStartTime = useRef<number>(0);

    const { completeDailySession, token } = useApp();
    const router = useRouter();

    // 请求权限
    useEffect(() => {
        const requestPermissions = async () => {
            if (!permissionResponse?.granted) {
                await requestPermission();
            }
        };
        requestPermissions();
    }, []);

    // 初始化：获取第一个问题
    useEffect(() => {
        console.log('🔍 [VOICE DEBUG] 初始化 useEffect 触发:', {
            micGranted: permissionResponse?.granted,
            hasQuestion: !!currentQuestion,
            token: !!token
        });

        if (permissionResponse?.granted && !currentQuestion) {
            console.log('🔍 [VOICE DEBUG] 条件满足，调用 initializeSession');
            initializeSession();
        }
    }, [permissionResponse]);

    // 有题目且未在录制/处理时自动开始录制
    useEffect(() => {
        console.log('🔍 [VOICE DEBUG] useEffect 触发 - 自动录制检查:', {
            micGranted: permissionResponse?.granted,
            hasQuestion: !!currentQuestion,
            isRecording,
            isProcessing,
            currentLayer
        });

        if (
            permissionResponse?.granted &&
            currentQuestion &&
            !isRecording &&
            !isProcessing
        ) {
            console.log('🔍 [VOICE DEBUG] 条件满足，准备开始录制...');
            startRecording();
        }
    }, [permissionResponse?.granted, currentQuestion, isRecording, isProcessing]);

    // 每次进入此页时触发
    useFocusEffect(
        useCallback(() => {
            if (
                permissionResponse?.granted &&
                currentQuestion &&
                !isRecording &&
                !isProcessing
            ) {
                const t = setTimeout(() => startRecording(), 100);
                return () => clearTimeout(t);
            }
        }, [permissionResponse?.granted, currentQuestion, isRecording, isProcessing])
    );

    // 脉冲动画（录制指示器）
    useEffect(() => {
        if (isRecording) {
            const pulseAnimation = Animated.loop(
                Animated.sequence([
                    Animated.timing(pulseAnim, {
                        toValue: 1.3,
                        duration: 800,
                        useNativeDriver: true,
                    }),
                    Animated.timing(pulseAnim, {
                        toValue: 1,
                        duration: 800,
                        useNativeDriver: true,
                    }),
                ])
            );
            pulseAnimation.start();
            return () => pulseAnimation.stop();
        }
    }, [isRecording]);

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
        console.log('🔍 [VOICE DEBUG] initializeSession 被调用');
        if (isInitialized.current) {
            console.log('🔍 [VOICE DEBUG] 已经初始化过，跳过');
            return;
        }
        isInitialized.current = true;

        try {
            if (!token) {
                console.log('❌ [VOICE DEBUG] 未找到认证令牌');
                setError('未找到认证令牌');
                return;
            }

            console.log('🔍 [VOICE DEBUG] 开始获取初始问题');
            const response = await voiceService.getInitialQuestion('晴天', token);
            console.log('🔍 [VOICE DEBUG] 初始问题响应:', JSON.stringify(response, null, 2));

            if (response.success && response.data) {
                console.log('🔍 [VOICE DEBUG] 设置初始问题:', response.data.question);
                setCurrentQuestion(response.data.question);
                setCurrentLayer(response.data.layer);
            } else {
                console.log('❌ [VOICE DEBUG] 获取初始问题失败，响应:', response);
            }
        } catch (err) {
            console.error('获取初始问题失败:', err);
            setError(err instanceof Error ? err.message : '获取问题失败');
            isInitialized.current = false;
        }
    };

    const startRecording = async () => {
        console.log('🔍 [VOICE DEBUG] startRecording 被调用');

        if (isRecording || recordingRef.current) {
            console.log('⚠️ [VOICE DEBUG] 已经在录制中，跳过此次调用');
            return;
        }

        if (Platform.OS === 'web') {
            console.warn('⚠️ 当前在 Web 平台，音频录制功能可能不稳定');
            setWarning('Web 平台录制功能有限，建议使用真机测试');
            setTimeout(() => setWarning(null), 5000);
        }

        try {
            // 配置音频模式
            await Audio.setAudioModeAsync({
                allowsRecordingIOS: true,
                playsInSilentModeIOS: true,
            });

            console.log('🔍 [VOICE DEBUG] 开始新的录制...');
            setIsRecording(true);
            recordingStartTime.current = Date.now();

            const { recording } = await Audio.Recording.createAsync(
                Audio.RecordingOptionsPresets.HIGH_QUALITY
            );
            recordingRef.current = recording;

            console.log('✅ 录制已开始');
        } catch (err) {
            console.error('开始录制失败:', err);
            setError('录制失败，请重试');
            setIsRecording(false);
            recordingRef.current = null;
        }
    };

    const stopRecording = async () => {
        if (!recordingRef.current) {
            console.log('🔍 [VOICE DEBUG] recordingRef 不存在，无法停止录制');
            return;
        }

        setIsProcessing(true);
        setIsRecording(false);

        console.log('🔍 [VOICE DEBUG] 开始停止录制...');

        try {
            const recording = recordingRef.current;
            await recording.stopAndUnloadAsync();
            
            // 重置音频模式
            await Audio.setAudioModeAsync({
                allowsRecordingIOS: false,
            });

            const uri = recording.getURI();
            recordingRef.current = null;

            console.log('🔍 [VOICE DEBUG] 录制停止，URI:', uri);

            if (uri) {
                console.log('✅ [VOICE DEBUG] 成功获取音频，开始处理');
                await processAudio(uri);
            } else {
                console.error('⚠️ 无法上传：无音频 URI');
                setWarning('录制失败，请重新录制');
                setIsProcessing(false);
                setTimeout(() => setWarning(null), 3000);
            }
        } catch (err) {
            console.error('停止录制失败:', err);
            recordingRef.current = null;
            setWarning('录制处理失败，请重新录制');
            setIsProcessing(false);
            setTimeout(() => setWarning(null), 3000);
        }
    };

    const processAudio = async (audioUri: string) => {
        console.log('processAudio 开始，URI:', audioUri);
        if (!token) {
            setError('未找到认证令牌');
            setIsProcessing(false);
            return;
        }

        try {
            console.log('正在上传音频并处理...');
            const processResult = await voiceService.processVoice(audioUri, token);
            console.log('音频处理完成:', processResult.success);

            if (!processResult.success) {
                throw new Error('音频处理失败');
            }

            // 保存对话记录
            const record: ConversationRecord = {
                question: currentQuestion,
                answer: processResult.data.transcription,
                layer: currentLayer,
                voiceEmotion: processResult.data.voice_emotion,
            };

            const updatedHistory = [...conversationHistory, record];
            setConversationHistory(updatedHistory);

            // 如果还没有完成3个问题，获取下一个问题
            if (currentLayer < 3) {
                await getNextQuestion(
                    processResult.data.transcription,
                    updatedHistory,
                    record.voiceEmotion ?? undefined
                );
            } else {
                console.log('Conversation finished (loop), navigating to result. History:', updatedHistory);
                setIsProcessing(false);
                router.replace({
                    pathname: '/voice-result',
                    params: { history: JSON.stringify(updatedHistory) }
                });
            }
        } catch (err) {
            console.error('处理音频失败:', err);
            const msg = err instanceof Error ? err.message : String(err);
            setError(msg || '处理失败');
            setIsProcessing(false);
            setTimeout(() => {
                completeDailySession();
                router.replace('/(tabs)');
            }, 2000);
        }
    };

    const getNextQuestion = async (
        userResponse: string,
        currentHistory: ConversationRecord[],
        voiceEmotion?: string
    ) => {
        try {
            if (!token) return;

            console.log('🔍 [VOICE DEBUG] 请求下一个问题, currentLayer:', currentLayer);

            const response = await voiceService.getFollowUpQuestion(
                currentQuestion,
                userResponse,
                currentLayer,
                token,
                voiceEmotion ?? undefined
            );

            console.log('🔍 [VOICE DEBUG] 收到响应:', JSON.stringify(response, null, 2));

            if (response.success && response.data) {
                if (response.data.finished || !response.data.question) {
                    console.log('Conversation finished (api), navigating to result. History:', currentHistory);
                    setIsProcessing(false);
                    router.replace({
                        pathname: '/voice-result',
                        params: { history: JSON.stringify(currentHistory) }
                    });
                } else {
                    console.log('🔍 [VOICE DEBUG] 设置新问题:', response.data.question);
                    const nextLayer = response.data.layer && response.data.layer > currentLayer
                        ? response.data.layer
                        : currentLayer + 1;

                    setCurrentLayer(nextLayer);
                    setIsProcessing(false);

                    setTimeout(() => {
                        setCurrentQuestion(response.data.question);
                        console.log('🔍 [VOICE DEBUG] 状态已更新, 等待自动录制触发...');
                    }, 100);
                }
            } else {
                console.error('获取问题失败: 响应异常', response);
                setError('获取问题异常');
                setIsProcessing(false);
            }
        } catch (err) {
            console.error('获取下一个问题失败:', err);
            setError(err instanceof Error ? err.message : '获取问题失败');
            setIsProcessing(false);
        }
    };

    const handlePress = async () => {
        if (isProcessing || !isRecording) return;

        if (!recordingRef.current) {
            console.log('录制还未就绪，请稍候');
            return;
        }

        const recordingDuration = Date.now() - recordingStartTime.current;
        const MIN_RECORDING_DURATION = 2000;

        if (recordingDuration < MIN_RECORDING_DURATION) {
            console.log(`录制时间太短（${recordingDuration}ms），至少需要2秒`);
            return;
        }

        console.log('停止录制，录制时长:', recordingDuration, 'ms');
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

    if (!permissionResponse) {
        return <View />;
    }

    if (!permissionResponse.granted) {
        return (
            <View style={styles.container}>
                <LinearGradient
                    colors={['#1a1a2e', '#16213e', '#0f3460']}
                    style={StyleSheet.absoluteFill}
                />
                <Text style={{ textAlign: 'center', marginTop: 100, color: '#fff' }}>
                    需要麦克风权限来体验语音通话功能
                </Text>
                <TouchableWithoutFeedback onPress={() => requestPermission()}>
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
                <LinearGradient
                    colors={['#1a1a2e', '#16213e', '#0f3460']}
                    style={StyleSheet.absoluteFill}
                />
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
            {/* 深色渐变背景 */}
            <LinearGradient
                colors={['#1a1a2e', '#16213e', '#0f3460']}
                style={StyleSheet.absoluteFill}
            />

            {/* 装饰性光晕 */}
            <View style={styles.glowCircle1} />
            <View style={styles.glowCircle2} />

            <View style={styles.overlay}>
                <TouchableOpacity style={styles.skipButton} onPress={handleSkip}>
                    <ThemedText style={styles.skipText}>跳过</ThemedText>
                </TouchableOpacity>

                {/* 标题区域 */}
                <View style={styles.headerContainer}>
                    <Ionicons name="mic" size={32} color="#4A90E2" />
                    <ThemedText style={styles.headerTitle}>语音对话</ThemedText>
                    <ThemedText style={styles.headerSubtitle}>Voice Conversation</ThemedText>
                </View>

                {/* 问题显示 */}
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

                {isProcessing && (
                    <View style={styles.processingContainer}>
                        <ActivityIndicator size="large" color="#fff" />
                        <ThemedText style={styles.processingText}>正在处理语音...</ThemedText>
                    </View>
                )}

                {warning && (
                    <View style={styles.warningContainer}>
                        <ThemedText style={styles.warningText}>{warning}</ThemedText>
                    </View>
                )}

                {!isProcessing && (
                    <View style={styles.bottomContainer}>
                        <TouchableOpacity
                            onPress={handlePress}
                            activeOpacity={0.85}
                            style={styles.micButtonTouchable}
                        >
                            <View style={styles.micButtonContainer}>
                                {/* 脉冲圈 */}
                                {isRecording && (
                                    <Animated.View
                                        style={[
                                            styles.pulseRing,
                                            { transform: [{ scale: pulseAnim }] }
                                        ]}
                                    />
                                )}
                                <Animated.View
                                    style={[
                                        styles.micButton,
                                        {
                                            transform: [{ scale: scaleAnim }],
                                            backgroundColor: isRecording ? '#E74C3C' : '#4A90E2',
                                        },
                                    ]}
                                >
                                    <Ionicons 
                                        name={isRecording ? "stop" : "mic"} 
                                        size={40} 
                                        color="#fff" 
                                    />
                                </Animated.View>
                                {isRecording && <ThemedText style={styles.hintText}>点击结束回答</ThemedText>}
                            </View>
                        </TouchableOpacity>

                        {isRecording && (
                            <Animated.View
                                style={[
                                    styles.listeningContainer,
                                    {
                                        transform: [{ translateY: bounceAnim }],
                                    },
                                ]}
                            >
                                <View style={styles.listeningDot} />
                                <ThemedText style={styles.listeningText}>正在聆听...</ThemedText>
                            </Animated.View>
                        )}
                    </View>
                )}
            </View>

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
                            <ThemedText style={styles.modalMessage}>确定要跳过本次练习吗？这将直接结束当前的语音环节。</ThemedText>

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
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    overlay: {
        flex: 1,
        justifyContent: 'space-between',
        paddingVertical: 60,
    },
    glowCircle1: {
        position: 'absolute',
        width: 300,
        height: 300,
        borderRadius: 150,
        backgroundColor: 'rgba(74, 144, 226, 0.15)',
        top: -50,
        right: -100,
    },
    glowCircle2: {
        position: 'absolute',
        width: 250,
        height: 250,
        borderRadius: 125,
        backgroundColor: 'rgba(74, 144, 226, 0.1)',
        bottom: 100,
        left: -80,
    },
    headerContainer: {
        alignItems: 'center',
        paddingTop: 40,
    },
    headerTitle: {
        color: '#fff',
        fontSize: 28,
        fontWeight: '700',
        marginTop: 12,
    },
    headerSubtitle: {
        color: 'rgba(255,255,255,0.5)',
        fontSize: 14,
        marginTop: 4,
    },
    toastContainer: {
        alignItems: 'center',
        paddingHorizontal: 20,
    },
    toast: {
        backgroundColor: 'rgba(255,255,255,0.15)',
        paddingVertical: 20,
        paddingHorizontal: 30,
        borderRadius: 20,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    toastText: {
        color: '#fff',
        fontSize: 18,
        textAlign: 'center',
        marginBottom: 8,
        lineHeight: 26,
    },
    progressText: {
        color: 'rgba(255,255,255,0.5)',
        fontSize: 14,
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
    warningContainer: {
        position: 'absolute',
        top: '50%',
        left: 20,
        right: 20,
        backgroundColor: 'rgba(255, 152, 0, 0.9)',
        paddingVertical: 15,
        paddingHorizontal: 20,
        borderRadius: 12,
        alignItems: 'center',
        zIndex: 50,
    },
    warningText: {
        color: '#fff',
        fontSize: 16,
        textAlign: 'center',
        fontWeight: '600',
    },
    bottomContainer: {
        alignItems: 'center',
        marginBottom: 60,
    },
    micButtonTouchable: {
        alignItems: 'center',
        justifyContent: 'center',
        minWidth: 160,
        minHeight: 160,
    },
    micButtonContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        width: 120,
        height: 120,
    },
    pulseRing: {
        position: 'absolute',
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: 'rgba(231, 76, 60, 0.3)',
    },
    micButton: {
        width: 80,
        height: 80,
        borderRadius: 40,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#4A90E2',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
        elevation: 8,
    },
    hintText: {
        position: 'absolute',
        bottom: -35,
        color: 'rgba(255,255,255,0.8)',
        fontSize: 14,
        fontWeight: '600',
    },
    skipButton: {
        position: 'absolute',
        bottom: 60,
        right: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        paddingVertical: 10,
        paddingHorizontal: 18,
        borderRadius: 25,
        zIndex: 100,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.2)',
    },
    skipText: {
        color: 'rgba(255,255,255,0.8)',
        fontSize: 14,
        fontWeight: '600',
        letterSpacing: 0.5,
    },
    listeningContainer: {
        marginTop: 40,
        alignItems: 'center',
        flexDirection: 'row',
    },
    listeningDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#E74C3C',
        marginRight: 8,
    },
    listeningText: {
        color: 'rgba(255,255,255,0.8)',
        fontSize: 16,
        fontWeight: '600',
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
    confirmButton: {},
    confirmButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
        zIndex: 1,
    },
});
