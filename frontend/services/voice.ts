import { ApiResponse, apiService } from './api';

// 引导问题相关接口（复用 video.ts 的定义）
export interface InitialQuestionResponse {
    question: string;
    layer: number;
    description: string;
}

export interface FollowUpQuestionResponse {
    question: string | null;
    layer: number | null;
    description: string;
    finished?: boolean;
}

// 语音处理响应（仅转录 + 语音情绪，无面部情绪）
export interface ProcessVoiceResponse {
    transcription: string;
    voice_emotion: string;
}

class VoiceService {
    /**
     * 获取初始引导问题（第一层）
     * 复用 guide 接口
     */
    async getInitialQuestion(weather: string, token: string): Promise<ApiResponse<InitialQuestionResponse>> {
        return apiService.post<ApiResponse<InitialQuestionResponse>>(
            '/api/v1/guide/initial',
            { weather },
            token
        );
    }

    /**
     * 获取后续引导问题（第二层或第三层）
     * 语音通话仅传递 voice_emotion，不传 face_emotion
     */
    async getFollowUpQuestion(
        previousQuestion: string,
        userResponse: string,
        questionLayer: number,
        token: string,
        voiceEmotion?: string | null
    ): Promise<ApiResponse<FollowUpQuestionResponse>> {
        const body: Record<string, unknown> = {
            previous_question: previousQuestion,
            user_response: userResponse,
            question_layer: questionLayer,
        };
        if (voiceEmotion != null && voiceEmotion !== '') {
            body.voice_emotion = voiceEmotion;
        }
        return apiService.post<ApiResponse<FollowUpQuestionResponse>>(
            '/api/v1/guide/follow-up',
            body,
            token
        );
    }

    /**
     * 上传音频并处理：转录 + 语音情绪
     * @param audioUri 音频文件 URI
     * @param token 认证令牌
     */
    async processVoice(audioUri: string, token: string): Promise<ApiResponse<ProcessVoiceResponse>> {
        const file = {
            uri: audioUri,
            type: 'audio/m4a',
            name: `recording_${Date.now()}.m4a`,
        };
        return apiService.uploadFile<ApiResponse<ProcessVoiceResponse>>(
            '/api/v1/voice/process',
            file,
            'audio',
            token,
            120000 // 2分钟超时
        );
    }
}

export const voiceService = new VoiceService();
