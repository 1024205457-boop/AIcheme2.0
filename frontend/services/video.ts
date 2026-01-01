import { ApiResponse, apiService } from './api';

// 引导问题相关接口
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

// 视频转录响应
export interface TranscriptionResponse {
    transcription: string;
    emotion: {
        angry: number;
        sad: number;
        neutral: number;
        happy: number;
    };
}

// 视频情绪分析响应
export interface EmotionAnalysisResponse {
    emotion_stats: {
        angry: number;
        disgust: number;
        fear: number;
        happy: number;
        sad: number;
        surprise: number;
        neutral: number;
    };
}

class VideoService {
    /**
     * 获取初始引导问题（第一层）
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
     */
    async getFollowUpQuestion(
        previousQuestion: string,
        userResponse: string,
        questionLayer: number,
        token: string
    ): Promise<ApiResponse<FollowUpQuestionResponse>> {
        return apiService.post<ApiResponse<FollowUpQuestionResponse>>(
            '/api/v1/guide/follow-up',
            {
                previous_question: previousQuestion,
                user_response: userResponse,
                question_layer: questionLayer,
            },
            token
        );
    }

    /**
     * 上传视频并转录为文字，返回转录文本和语音情绪
     */
    async transcribeVideo(videoUri: string, token: string): Promise<ApiResponse<TranscriptionResponse>> {
        const file = {
            uri: videoUri,
            type: 'video/mp4',
            name: `recording_${Date.now()}.mp4`,
        };

        return apiService.uploadFile<ApiResponse<TranscriptionResponse>>(
            '/api/v1/video/transcribe',
            file,
            'video',
            token
        );
    }

    /**
     * 上传视频并分析面部情绪
     */
    async analyzeVideoEmotion(videoUri: string, token: string): Promise<ApiResponse<EmotionAnalysisResponse>> {
        const file = {
            uri: videoUri,
            type: 'video/mp4',
            name: `recording_${Date.now()}.mp4`,
        };

        return apiService.uploadFile<ApiResponse<EmotionAnalysisResponse>>(
            '/api/v1/video/emotion',
            file,
            'video',
            token
        );
    }
}

export const videoService = new VideoService();
