import { authService, User } from '@/services/auth';
import { SuggestionResponse } from '@/services/suggestion';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, ReactNode, useContext, useEffect, useState } from 'react';

export interface MoodRecord {
    date: string; // YYYY-MM-DD
    moodType: 'good' | 'mid' | 'bad';
    suggestion: SuggestionResponse;
}

type AppContextType = {
    isLoggedIn: boolean;
    hasOnboarded: boolean;
    hasDailySession: boolean;
    user: User | null;
    token: string | null;
    isLoading: boolean;
    moodHistory: Record<string, MoodRecord>;
    login: (token: string, user: User) => Promise<void>;
    logout: () => Promise<void>;
    completeOnboarding: () => void;
    completeDailySession: () => void;
    resetDailySession: () => void;
    loadUserProfile: () => Promise<void>;
    saveMoodRecord: (record: MoodRecord) => Promise<void>;
};

const AppContext = createContext<AppContextType | undefined>(undefined);

const TOKEN_KEY = '@alcheme:token';
const USER_KEY = '@alcheme:user';
const MOOD_HISTORY_KEY = '@alcheme:mood_history';

export const AppProvider = ({ children }: { children: ReactNode }) => {
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [hasOnboarded, setHasOnboarded] = useState(false);
    const [hasDailySession, setHasDailySession] = useState(false);
    const [user, setUser] = useState<User | null>(null);
    const [token, setToken] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [moodHistory, setMoodHistory] = useState<Record<string, MoodRecord>>({});

    // 应用启动时恢复登录状态
    useEffect(() => {
        restoreSession();
    }, []);

    const restoreSession = async () => {
        try {
            const savedToken = await AsyncStorage.getItem(TOKEN_KEY);
            const savedUser = await AsyncStorage.getItem(USER_KEY);
            const savedMoodHistory = await AsyncStorage.getItem(MOOD_HISTORY_KEY);

            if (savedMoodHistory) {
                try {
                    setMoodHistory(JSON.parse(savedMoodHistory));
                } catch (e) {
                    console.error('Failed to parse mood history:', e);
                }
            }

            if (savedToken && savedUser) {
                setToken(savedToken);
                setUser(JSON.parse(savedUser));
                setIsLoggedIn(true);

                // 尝试刷新用户信息
                try {
                    const response = await authService.getProfile(savedToken);
                    if (response.success) {
                        setUser(response.data);
                        await AsyncStorage.setItem(USER_KEY, JSON.stringify(response.data));
                    }
                } catch (error) {
                    // 如果 token 失效，清除登录状态
                    console.log('Token expired, clearing session');
                    await clearSession();
                }
            }
        } catch (error) {
            console.error('Failed to restore session:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const login = async (newToken: string, newUser: User) => {
        try {
            setToken(newToken);
            setUser(newUser);
            setIsLoggedIn(true);

            // 持久化存储
            await AsyncStorage.setItem(TOKEN_KEY, newToken);
            await AsyncStorage.setItem(USER_KEY, JSON.stringify(newUser));
        } catch (error) {
            console.error('Failed to save session:', error);
            throw error;
        }
    };

    const clearSession = async () => {
        setIsLoggedIn(false);
        setHasOnboarded(false);
        setHasDailySession(false);
        setUser(null);
        setToken(null);

        await AsyncStorage.removeItem(TOKEN_KEY);
        await AsyncStorage.removeItem(USER_KEY);
    };

    const logout = async () => {
        await clearSession();
    };

    const loadUserProfile = async () => {
        if (!token) {
            throw new Error('No token available');
        }

        try {
            const response = await authService.getProfile(token);
            if (response.success) {
                setUser(response.data);
                await AsyncStorage.setItem(USER_KEY, JSON.stringify(response.data));
            }
        } catch (error) {
            console.error('Failed to load user profile:', error);
            // 如果是认证错误，清除会话
            if (error instanceof Error && error.message.includes('认证')) {
                await clearSession();
            }
            throw error;
        }
    };

    const saveMoodRecord = async (record: MoodRecord) => {
        try {
            const newHistory = { ...moodHistory, [record.date]: record };
            setMoodHistory(newHistory);
            await AsyncStorage.setItem(MOOD_HISTORY_KEY, JSON.stringify(newHistory));
        } catch (error) {
            console.error('Failed to save mood record:', error);
        }
    };

    const completeOnboarding = () => setHasOnboarded(true);
    const completeDailySession = () => setHasDailySession(true);
    const resetDailySession = () => setHasDailySession(false);

    return (
        <AppContext.Provider
            value={{
                isLoggedIn,
                hasOnboarded,
                hasDailySession,
                user,
                token,
                isLoading,
                moodHistory,
                login,
                logout,
                completeOnboarding,
                completeDailySession,
                resetDailySession,
                loadUserProfile,
                saveMoodRecord,
            }}
        >
            {children}
        </AppContext.Provider>
    );
};

export const useApp = () => {
    const context = useContext(AppContext);
    if (context === undefined) {
        throw new Error('useApp must be used within an AppProvider');
    }
    return context;
};
