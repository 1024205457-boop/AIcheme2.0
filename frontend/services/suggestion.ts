import { ApiResponse, apiService } from './api';

export interface SuggestionResponse {
    main_content: string;
    actionable_suggestions: string[];
    video_keywords: string[];
}

class SuggestionService {
    /**
     * 生成生活建议
     * @param transcription 用户的文字内容（视频转录）
     * @param emotionTags 情感标签列表
     * @param token JWT令牌
     */
    async generateSuggestion(
        transcription: string,
        emotionTags: string[],
        token: string
    ): Promise<ApiResponse<SuggestionResponse>> {
        return apiService.post<ApiResponse<SuggestionResponse>>(
            '/api/v1/suggestion/generate',
            {
                transcription,
                emotion_tags: emotionTags
            },
            token
        );
    }
}

export const suggestionService = new SuggestionService();
