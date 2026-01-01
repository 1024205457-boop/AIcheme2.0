import React, { createContext, ReactNode, useContext, useState } from 'react';

type AppContextType = {
    isLoggedIn: boolean;
    hasOnboarded: boolean;
    hasDailySession: boolean;
    login: () => void;
    logout: () => void;
    completeOnboarding: () => void;
    completeDailySession: () => void;
    resetDailySession: () => void;
};

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider = ({ children }: { children: ReactNode }) => {
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [hasOnboarded, setHasOnboarded] = useState(false);
    const [hasDailySession, setHasDailySession] = useState(false);

    const login = () => setIsLoggedIn(true);
    const logout = () => {
        setIsLoggedIn(false);
        setHasOnboarded(false);
        setHasDailySession(false);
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
                login,
                logout,
                completeOnboarding,
                completeDailySession,
                resetDailySession,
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
