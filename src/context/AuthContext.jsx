import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient.js';
import { friendlyError } from '../lib/errors.js';
import { getProfile } from '../services/profileService.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [session, setSession] = useState(null);
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [authError, setAuthError] = useState('');

    useEffect(() => {
        if (!isSupabaseConfigured || !supabase) {
            setLoading(false);
            return undefined;
        }

        let mounted = true;

        supabase.auth
            .getSession()
            .then(({ data, error }) => {
                if (!mounted) return;
                if (error) setAuthError(friendlyError(error, 'Gagal memeriksa sesi login.'));
                setSession(data?.session || null);
            })
            .catch((error) => {
                if (!mounted) return;
                setAuthError(friendlyError(error, 'Gagal memeriksa sesi login.'));
                setLoading(false);
            });

        const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
            if (!mounted) return;
            setSession(nextSession || null);
        });

        return () => {
            mounted = false;
            listener?.subscription?.unsubscribe();
        };
    }, []);

    useEffect(() => {
        if (!isSupabaseConfigured || !supabase) {
            setLoading(false);
            return undefined;
        }

        if (!session?.user?.id) {
            setProfile(null);
            setLoading(false);
            return undefined;
        }

        let cancelled = false;
        setLoading(true);

        getProfile(session.user.id)
            .then(async (nextProfile) => {
                if (cancelled) return;

                if (!nextProfile) {
                    throw new Error(
                        'Profil pengguna tidak ditemukan. Pastikan migration dan trigger profile sudah dijalankan.'
                    );
                }

                if (!nextProfile.isActive) {
                    setProfile(null);
                    setAuthError('Akun Anda dinonaktifkan. Hubungi admin CALORA.');
                    await supabase.auth.signOut();
                    return;
                }

                setProfile(nextProfile);
                setAuthError('');
            })
            .catch((error) => {
                if (cancelled) return;
                setProfile(null);
                setAuthError(friendlyError(error, 'Gagal memuat profil pengguna.'));
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [session?.user?.id]);

    async function signIn(email, password) {
        setAuthError('');
        if (!supabase) {
            throw new Error('Supabase belum dikonfigurasi.');
        }

        const { data, error } = await supabase.auth.signInWithPassword({
            email: email.trim().toLowerCase(),
            password,
        });

        if (error) {
            const message = friendlyError(error, 'Login gagal.');
            setAuthError(message);
            throw new Error(message);
        }

        const nextProfile = await getProfile(data.user.id);
        if (!nextProfile) {
            await supabase.auth.signOut();
            throw new Error('Profil pengguna tidak ditemukan. Hubungi admin.');
        }
        if (!nextProfile.isActive) {
            await supabase.auth.signOut();
            const message = 'Akun Anda dinonaktifkan. Hubungi admin CALORA.';
            setAuthError(message);
            throw new Error(message);
        }

        setProfile(nextProfile);
        setSession(data.session);
        return nextProfile;
    }

    async function signOut() {
        if (!supabase) return;
        await supabase.auth.signOut();
        setProfile(null);
        setSession(null);
        setAuthError('');
    }

    async function refreshProfile() {
        if (!session?.user?.id) return null;
        const nextProfile = await getProfile(session.user.id);
        setProfile(nextProfile);
        return nextProfile;
    }

    const value = useMemo(
        () => ({
            configured: isSupabaseConfigured,
            session,
            user: session?.user || null,
            profile,
            role: profile?.role || null,
            loading,
            authError,
            signIn,
            signOut,
            refreshProfile,
            setAuthError,
        }),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [session, profile, loading, authError]
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) throw new Error('useAuth harus dipakai di dalam AuthProvider');
    return context;
}
