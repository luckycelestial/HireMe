import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from './useAuth';
import { usePreferences } from './usePreferences';
import * as authService from '../api/authService';
import { getDashboardRoute, getSafePostAuthRedirect } from '../utils/routes';

export function useWhatsappAuth(defaultRole = 'candidate') {
  const { completeSession } = useAuth();
  const { language } = usePreferences();
  const isTa = language === 'ta';
  const navigate = useNavigate();
  const location = useLocation();

  const [waSession, setWaSession] = useState(null);
  const [waLoading, setWaLoading] = useState(false);

  const [pendingProfileAuth, setPendingProfileAuth] = useState(null);
  const [fullNameInput, setFullNameInput] = useState('');
  const [ageInput, setAgeInput] = useState('');
  const [genderInput, setGenderInput] = useState('');
  const [maritalInput, setMaritalInput] = useState('');
  const [districtInput, setDistrictInput] = useState('');
  const [qualificationInput, setQualificationInput] = useState('10th');
  const [companyNameInput, setCompanyNameInput] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const pollRef = useRef(null);

  const stopWaPolling = () => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  };

  useEffect(() => () => stopWaPolling(), []);

  const handleAuthenticatedWhatsapp = (data) => {
    stopWaPolling();
    sessionStorage.removeItem('hireme_wa_session');
    setWaSession(null);
    const needsOnboarding =
      data.isNewUser ||
      ((data.user.firstName === 'ThiranJobs' || data.user.firstName === 'HireMe') &&
        data.user.lastName === 'User');
    if (needsOnboarding) {
      localStorage.setItem('jb_access_token', data.accessToken);
      localStorage.setItem('jb_refresh_token', data.refreshToken);
      setPendingProfileAuth({
        user: data.user,
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
      });
    } else {
      completeSession(data.user, data.accessToken, data.refreshToken);
      toast.success(
        isTa ? 'வாட்ஸ்அப் மூலம் உள்நுழைந்தீர்கள்!' : 'Signed in via WhatsApp!',
      );
      const nextPath = getSafePostAuthRedirect(location, data.user.role);
      navigate(nextPath, { replace: true });
    }
  };

  const startPollingWhatsappSession = (session) => {
    if (!session?.configured || !session?.sessionId) return;
    pollRef.current = setInterval(async () => {
      try {
        const statusRes = await authService.getWhatsappLoginStatus(session.sessionId);
        const data = statusRes?.data;
        if (data?.status === 'authenticated' && data?.accessToken && data?.user) {
          handleAuthenticatedWhatsapp(data);
        } else if (data?.status === 'expired' || data?.status === 'consumed') {
          stopWaPolling();
          sessionStorage.removeItem('hireme_wa_session');
          toast.error(
            isTa ? 'குறியீடு காலாவதியானது. மீண்டும் முயற்சிக்கவும்.' : 'Code expired. Please try again.',
          );
          setWaSession(null);
        }
      } catch {
        // keep polling quietly until expiry
      }
    }, 2500);
  };

  const startWhatsappAuth = async (roleOverride) => {
    const targetRole = roleOverride || defaultRole;
    setWaLoading(true);
    stopWaPolling();
    try {
      const rawSaved = sessionStorage.getItem('hireme_wa_session');
      if (rawSaved) {
        try {
          const saved = JSON.parse(rawSaved);
          if (saved?.sessionId && saved?.expiresAt && new Date(saved.expiresAt).getTime() > Date.now()) {
            const statusRes = await authService.getWhatsappLoginStatus(saved.sessionId);
            const data = statusRes?.data;
            if (data?.status === 'authenticated' && data?.accessToken && data?.user) {
              handleAuthenticatedWhatsapp(data);
              return;
            }
            if (data?.status === 'pending') {
              setWaSession(saved);
              startPollingWhatsappSession(saved);
              return;
            }
          }
        } catch {
          // fall through to creating a fresh session
        }
        sessionStorage.removeItem('hireme_wa_session');
      }

      const res = await authService.startWhatsappLogin({
        role: targetRole,
        preferredLanguage: language,
      });
      const session = res?.data;
      if (!session?.sessionId) throw new Error('Could not start WhatsApp verification.');
      sessionStorage.setItem('hireme_wa_session', JSON.stringify(session));
      setWaSession(session);
      startPollingWhatsappSession(session);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not start WhatsApp login.');
    } finally {
      setWaLoading(false);
    }
  };

  const closeWaModal = () => {
    stopWaPolling();
    setWaSession(null);
  };

  const handleCompleteOnboarding = async (e) => {
    e.preventDefault();
    if (!pendingProfileAuth) return;

    const trimmedName = fullNameInput.trim();
    if (trimmedName.length < 2) {
      toast.error(isTa ? 'உங்கள் பெயரை உள்ளிடவும்' : 'Please enter your name');
      return;
    }

    const isEmployer = pendingProfileAuth.user.role === 'company';
    if (isEmployer && !companyNameInput.trim()) {
      toast.error(isTa ? 'நிறுவனத்தின் பெயரை உள்ளிடவும்' : 'Please enter your company or shop name');
      return;
    }

    if (!isEmployer) {
      const parsedAge = Number(ageInput);
      if (!ageInput || Number.isNaN(parsedAge) || parsedAge < 14 || parsedAge > 100) {
        toast.error(isTa ? 'வயது 14 முதல் 100 வரை இருக்க வேண்டும்' : 'Please enter a valid age (14–100)');
        return;
      }
      if (!genderInput) {
        toast.error(isTa ? 'பாலினத்தைத் தேர்ந்தெடுக்கவும்' : 'Please select your gender');
        return;
      }
      if (!maritalInput) {
        toast.error(isTa ? 'திருமண நிலையைத் தேர்ந்தெடுக்கவும்' : 'Please select your marital status');
        return;
      }
    }

    const parts = trimmedName.split(/\s+/);
    const firstName = parts[0];
    const lastName = parts.slice(1).join(' ');

    setSavingProfile(true);
    try {
      const payload = {
        firstName,
        lastName,
        preferredLanguage: language,
      };

      if (districtInput.trim()) {
        payload.district = districtInput.trim();
        payload.location = districtInput.trim();
      }

      if (isEmployer) {
        payload.companyName = companyNameInput.trim();
      } else {
        payload.age = Number(ageInput);
        payload.gender = genderInput;
        payload.maritalStatus = maritalInput;
        if (qualificationInput) {
          payload.qualification = qualificationInput;
        }
      }

      const res = await authService.updateProfile(payload);
      const updatedUser = res?.data?.user || res?.user || { ...pendingProfileAuth.user, ...payload };
      completeSession(updatedUser, pendingProfileAuth.accessToken, pendingProfileAuth.refreshToken);
      setPendingProfileAuth(null);
      toast.success(isTa ? `வரவேற்கிறோம், ${firstName}!` : `Welcome, ${firstName}!`);
      const nextPath =
        updatedUser.role === 'company'
          ? getDashboardRoute('company')
          : getSafePostAuthRedirect(location, updatedUser.role);
      navigate(nextPath, { replace: true });
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not save profile');
    } finally {
      setSavingProfile(false);
    }
  };

  return {
    waSession,
    waLoading,
    startWhatsappAuth,
    closeWaModal,
    pendingProfileAuth,
    onboarding: {
      fullNameInput,
      setFullNameInput,
      ageInput,
      setAgeInput,
      genderInput,
      setGenderInput,
      maritalInput,
      setMaritalInput,
      districtInput,
      setDistrictInput,
      qualificationInput,
      setQualificationInput,
      companyNameInput,
      setCompanyNameInput,
      savingProfile,
      handleCompleteOnboarding,
    },
  };
}
