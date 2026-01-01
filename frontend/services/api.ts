import Constants from 'expo-constants';
import { FileSystemUploadType, uploadAsync } from 'expo-file-system/legacy';

// 从环境变量获取 API base URL
const API_BASE_URL = Constants.expoConfig?.extra?.apiBaseUrl || process.env.API_BASE_URL || 'http://localhost:8000';

export interface ApiResponse<T> {
    success: boolean;
    message: string;
    data: T;
}

export interface ApiError {
    detail: string;
}

class ApiService {
    private baseUrl: string;

    constructor(baseUrl: string) {
        this.baseUrl = baseUrl;
        console.log("初始化到：" + this.baseUrl)
    }

    private async request<T>(
        endpoint: string,
        options: RequestInit = {}
    ): Promise<T> {
        const url = `${this.baseUrl}${endpoint}`;

        const defaultHeaders: HeadersInit = {
            'Content-Type': 'application/json',
        };

        const config: RequestInit = {
            ...options,
            headers: {
                ...defaultHeaders,
                ...options.headers,
            },
        };

        try {
            const response = await fetch(url, config);
            const data = await response.json();

            if (!response.ok) {
                // 处理 API 错误响应
                const error = data as ApiError;
                throw new Error(error.detail || `HTTP error! status: ${response.status}`);
            }

            return data;
        } catch (error) {
            if (error instanceof Error) {
                throw error;
            }
            throw new Error('网络请求失败，请检查网络连接');
        }
    }

    async get<T>(endpoint: string, token?: string): Promise<T> {
        const headers: HeadersInit = {};
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        return this.request<T>(endpoint, {
            method: 'GET',
            headers,
        });
    }

    async post<T>(endpoint: string, body?: any, token?: string): Promise<T> {
        const headers: HeadersInit = {};
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        return this.request<T>(endpoint, {
            method: 'POST',
            headers,
            body: body ? JSON.stringify(body) : undefined,
        });
    }

    async put<T>(endpoint: string, body?: any, token?: string): Promise<T> {
        const headers: HeadersInit = {};
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        return this.request<T>(endpoint, {
            method: 'PUT',
            headers,
            body: body ? JSON.stringify(body) : undefined,
        });
    }

    async delete<T>(endpoint: string, token?: string): Promise<T> {
        const headers: HeadersInit = {};
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        return this.request<T>(endpoint, {
            method: 'DELETE',
            headers,
        });
    }

    async uploadFile<T>(
        endpoint: string,
        file: { uri: string; type: string; name: string },
        fieldName: string = 'video',
        token?: string
    ): Promise<T> {
        const url = `${this.baseUrl}${endpoint}`;

        console.log('上传文件到:', url);
        console.log('文件信息:', JSON.stringify(file));

        try {
            const headers: Record<string, string> = {
                'Accept': 'application/json',
            };

            if (token) {
                headers['Authorization'] = `Bearer ${token}`;
            }

            console.log('开始上传（使用 FileSystem.uploadAsync）...');

            const response = await uploadAsync(url, file.uri, {
                fieldName: fieldName,
                httpMethod: 'POST',
                uploadType: FileSystemUploadType.MULTIPART,
                headers: headers,
                mimeType: file.type,
            });

            console.log('上传响应状态:', response.status);

            if (response.status >= 200 && response.status < 300) {
                try {
                    return JSON.parse(response.body);
                } catch (e) {
                    throw new Error('解析响应失败');
                }
            } else {
                let errorDetail = `上传失败: ${response.status}`;
                try {
                    const errorData = JSON.parse(response.body);
                    if (errorData.detail) errorDetail = errorData.detail;
                } catch (e) {
                    // ignore JSON parse error for error response
                }
                throw new Error(errorDetail);
            }
        } catch (error) {
            console.error('上传出错:', error);
            if (error instanceof Error) {
                throw error;
            }
            throw new Error('网络请求失败，请检查网络连接');
        }
    }
}

export const apiService = new ApiService(API_BASE_URL);
