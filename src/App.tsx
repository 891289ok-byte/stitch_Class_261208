import { useCallback, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isValidEmail,
  OperationType,
  sanitizeContent,
  sanitizeEmail,
  sanitizeName,
} from './firebase';
import { ChatbotPage } from './pages/ChatbotPage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { SignUpPage } from './pages/SignUpPage';
import { UserInfoPage } from './pages/UserInfoPage';
import type { AppView, ChatMessage, UserProfile } from './types';

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 'starter-1',
    role: 'assistant',
    content:
      '안녕하세요! 오늘 어떤 학습 고민을 함께 나누고 싶으신가요? 궁금한 내용을 편하게 질문해 주세요.',
  },
];

const LOCAL_MESSAGES_KEY = 'study_chatbot_guest_messages';

function readGuestMessages(): ChatMessage[] {
  try {
    const raw = localStorage.getItem(LOCAL_MESSAGES_KEY);
    if (!raw) return INITIAL_MESSAGES;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
    return INITIAL_MESSAGES;
  } catch {
    return INITIAL_MESSAGES;
  }
}

function getInitialViewFromHash(): AppView {
  const hash = window.location.hash.replace('#', '');
  if (
    hash === 'home' ||
    hash === 'chatbot' ||
    hash === 'userinfo' ||
    hash === 'login' ||
    hash === 'signup'
  ) {
    return hash;
  }
  return 'home';
}

function getFirebaseAuthErrorMessage(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  const msg = error instanceof Error ? error.message : '';

  if (code === 'auth/operation-not-allowed' || msg.includes('operation-not-allowed')) {
    return 'Firebase 콘솔(Authentication > Sign-in method)에서 이메일/비밀번호 제공업체를 활성화해 주세요. 지금은 Google 계정을 통해 바로 로그인할 수 있습니다.';
  }
  if (code === 'auth/email-already-in-use' || msg.includes('email-already-in-use')) {
    return '이미 가입된 이메일 주소입니다. 로그인 페이지에서 로그인해 주세요.';
  }
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found'
  ) {
    return '이메일 또는 비밀번호가 올바르지 않습니다.';
  }
  if (code === 'auth/weak-password') {
    return '비밀번호는 6자 이상으로 입력해 주세요.';
  }
  if (code === 'auth/invalid-email') {
    return '올바른 이메일 주소 형식을 입력해 주세요.';
  }
  if (code === 'auth/too-many-requests') {
    return '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.';
  }
  if (code === 'auth/popup-closed-by-user') {
    return 'Google 인증 창이 닫혔습니다. 다시 시도해 주세요.';
  }
  if (code === 'auth/popup-blocked') {
    return '브라우저에서 팝업이 차단되었습니다. 팝업 차단을 해제한 뒤 다시 시도해 주세요.';
  }
  if (code === 'auth/unauthorized-domain') {
    return '현재 도메인이 Firebase Authentication 승인된 도메인에 등록되어 있지 않습니다.';
  }
  return '인증 처리 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.';
}

export default function App() {
  const [currentView, setCurrentView] = useState<AppView>(getInitialViewFromHash);
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>(() => readGuestMessages());
  const [isSending, setIsSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const navigate = useCallback((view: AppView) => {
    setCurrentView(view);
    if (window.location.hash !== `#${view}`) {
      window.location.hash = view;
    }
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setCurrentView(getInitialViewFromHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const syncFirebaseUserData = useCallback(async (fbUser: FirebaseUser) => {
    const providerId = fbUser.providerData[0]?.providerId ?? 'password';
    let profileName = sanitizeName(fbUser.displayName || '학습자') || '학습자';
    let profileEmail = sanitizeEmail(fbUser.email || '');

    if (!fbUser.emailVerified) {
      setUser({
        uid: fbUser.uid,
        name: profileName,
        email: profileEmail,
        emailVerified: false,
        providerId,
      });
      setMessages(readGuestMessages());
      return;
    }

    const userDocPath = `users/${fbUser.uid}`;
    const userRef = doc(db, 'users', fbUser.uid);

    try {
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        const data = snap.data() as { name?: string; email?: string };
        if (typeof data.name === 'string' && data.name.trim()) {
          profileName = data.name;
        }
        if (typeof data.email === 'string' && data.email.trim()) {
          profileEmail = data.email;
        }
      } else if (isValidEmail(profileEmail)) {
        try {
          await setDoc(userRef, {
            uid: fbUser.uid,
            name: profileName,
            email: profileEmail,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (createErr) {
          handleFirestoreError(createErr, OperationType.CREATE, userDocPath);
        }
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, userDocPath);
    }

    setUser({
      uid: fbUser.uid,
      name: profileName,
      email: profileEmail,
      emailVerified: true,
      providerId,
    });

    const messagesPath = `users/${fbUser.uid}/messages`;
    try {
      const msgQuery = query(
        collection(db, 'users', fbUser.uid, 'messages'),
        where('userId', '==', fbUser.uid),
        orderBy('createdAt', 'asc'),
        limit(50)
      );
      const msgSnap = await getDocs(msgQuery);
      if (msgSnap.empty) {
        setMessages(INITIAL_MESSAGES);
      } else {
        const loaded: ChatMessage[] = msgSnap.docs.map((d) => {
          const data = d.data() as { role?: string; content?: string };
          return {
            id: d.id,
            role: data.role === 'user' ? 'user' : 'assistant',
            content: typeof data.content === 'string' ? data.content : '',
          };
        });
        setMessages(loaded);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, messagesPath);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      setFirebaseUser(fbUser);
      setAuthReady(true);
      if (fbUser) {
        void syncFirebaseUserData(fbUser).catch((err) => {
          console.error('Failed to sync Firebase user data:', err);
        });
      } else {
        setUser(null);
        setMessages(readGuestMessages());
      }
    });
    return unsubscribe;
  }, [syncFirebaseUserData]);

  useEffect(() => {
    if (authReady && (!firebaseUser || !firebaseUser.emailVerified)) {
      try {
        localStorage.setItem(LOCAL_MESSAGES_KEY, JSON.stringify(messages));
      } catch {
        // Ignore storage quota errors
      }
    }
  }, [authReady, firebaseUser, messages]);

  const handleGoogleLogin = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      await syncFirebaseUserData(cred.user);
      navigate('chatbot');
    } catch (err) {
      setAuthError(getFirebaseAuthErrorMessage(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleEmailSignUp = async (name: string, email: string, password: string) => {
    const cleanName = sanitizeName(name);
    const cleanEmail = sanitizeEmail(email);

    if (!cleanName || !isValidEmail(cleanEmail)) {
      setAuthError('올바른 이름과 이메일 형식을 입력해 주세요.');
      return;
    }

    setAuthLoading(true);
    setAuthError(null);
    try {
      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      await updateProfile(cred.user, { displayName: cleanName });
      try {
        await sendEmailVerification(cred.user);
      } catch (verifyErr) {
        console.warn('Email verification send skipped:', verifyErr);
      }
      await syncFirebaseUserData(cred.user);
      navigate('chatbot');
    } catch (err) {
      setAuthError(getFirebaseAuthErrorMessage(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleEmailLogin = async (email: string, password: string) => {
    const cleanEmail = sanitizeEmail(email);
    if (!isValidEmail(cleanEmail)) {
      setAuthError('올바른 이메일 주소 형식을 입력해 주세요.');
      return;
    }

    setAuthLoading(true);
    setAuthError(null);
    try {
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
      await syncFirebaseUserData(cred.user);
      navigate('chatbot');
    } catch (err) {
      setAuthError(getFirebaseAuthErrorMessage(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleResetPassword = async (email: string): Promise<{ ok: boolean; message: string }> => {
    const cleanEmail = sanitizeEmail(email);
    if (!isValidEmail(cleanEmail)) {
      return { ok: false, message: '올바른 이메일 주소를 입력해 주세요.' };
    }

    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      return {
        ok: true,
        message: `${cleanEmail} 주소로 비밀번호 재설정 메일을 발송했습니다.`,
      };
    } catch (err) {
      return {
        ok: false,
        message: getFirebaseAuthErrorMessage(err),
      };
    }
  };

  const handleResendVerification = async (): Promise<{ ok: boolean; message: string }> => {
    if (!auth.currentUser) {
      return { ok: false, message: '로그인이 필요합니다.' };
    }
    try {
      await sendEmailVerification(auth.currentUser);
      return {
        ok: true,
        message: '인증 메일을 다시 발송했습니다. 메일함을 확인해 주세요.',
      };
    } catch (err) {
      return {
        ok: false,
        message: getFirebaseAuthErrorMessage(err),
      };
    }
  };

  const handleCheckVerification = async (): Promise<{ verified: boolean; message: string }> => {
    if (!auth.currentUser) {
      return { verified: false, message: '로그인이 필요합니다.' };
    }
    try {
      await reload(auth.currentUser);
      const refreshed = auth.currentUser;
      if (refreshed.emailVerified) {
        await refreshed.getIdToken(true);
        await syncFirebaseUserData(refreshed);
        return {
          verified: true,
          message: '이메일 인증이 확인되었습니다. 이제 계정이 클라우드와 동기화됩니다.',
        };
      }
      return {
        verified: false,
        message: '아직 이메일 인증이 완료되지 않았습니다. 메일함의 인증 링크를 먼저 클릭해 주세요.',
      };
    } catch {
      return {
        verified: false,
        message: '인증 상태를 확인하는 중 오류가 발생했습니다. 다시 시도해 주세요.',
      };
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setUser(null);
    setMessages(readGuestMessages());
    navigate('home');
  };

  const persistMessageToFirestore = async (
    uid: string,
    msgId: string,
    role: 'user' | 'assistant',
    content: string
  ) => {
    const path = `users/${uid}/messages/${msgId}`;
    try {
      await setDoc(doc(db, 'users', uid, 'messages', msgId), {
        userId: uid,
        role,
        content: sanitizeContent(content),
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const handleSendMessage = async (rawContent: string) => {
    const content = sanitizeContent(rawContent);
    if (!content) return;

    setChatError(null);
    const now = Date.now();
    const userMessage: ChatMessage = {
      id: `msg_${now}_u`,
      role: 'user',
      content,
      createdAt: now,
    };

    setMessages((prev) => [...prev, userMessage]);
    setIsSending(true);

    try {
      const response = await fetch('https://cavalry-getaway-chute.ngrok-free.dev/mentor/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'ngrok-skip-browser-warning': 'true',
        },
        body: JSON.stringify({
          session_id: 'student_1',
          question: content,
        }),
      });

      if (!response.ok) {
        let detail = '';
        try {
          const text = await response.text();
          if (text) detail = ` - ${text.slice(0, 120)}`;
        } catch {
          // Ignore response body read failure
        }
        throw new Error(`HTTP ${response.status} ${response.statusText}${detail}`);
      }

      let data: { answer?: unknown };
      try {
        data = (await response.json()) as { answer?: unknown };
      } catch {
        throw new Error('서버 응답을 JSON으로 해석하지 못했습니다.');
      }

      const answerText = typeof data?.answer === 'string' ? sanitizeContent(data.answer) : '';
      if (!answerText) {
        throw new Error('서버 응답 JSON에 answer 필드 값이 없습니다.');
      }

      const replyId = `msg_${Date.now()}_a`;
      const assistantMessage: ChatMessage = {
        id: replyId,
        role: 'assistant',
        content: answerText,
        createdAt: Date.now(),
      };

      setMessages((prev) => [...prev, assistantMessage]);

      if (firebaseUser && firebaseUser.emailVerified) {
        await persistMessageToFirestore(firebaseUser.uid, userMessage.id, 'user', content);
        await persistMessageToFirestore(firebaseUser.uid, replyId, 'assistant', answerText);
      }
    } catch (err) {
      const reason =
        err instanceof Error && err.message
          ? err.message
          : '알 수 없는 네트워크 오류가 발생했습니다.';
      setChatError(`통신 오류가 발생했습니다: ${reason}`);
    } finally {
      setIsSending(false);
    }
  };

  const handleResetChat = async () => {
    setChatError(null);
    if (firebaseUser && firebaseUser.emailVerified) {
      const messagesPath = `users/${firebaseUser.uid}/messages`;
      try {
        const snap = await getDocs(
          query(
            collection(db, 'users', firebaseUser.uid, 'messages'),
            where('userId', '==', firebaseUser.uid),
            limit(50)
          )
        );
        if (!snap.empty) {
          const batch = writeBatch(db);
          snap.docs.forEach((d) => batch.delete(d.ref));
          await batch.commit();
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, messagesPath);
      }
    } else {
      localStorage.removeItem(LOCAL_MESSAGES_KEY);
    }
    setMessages(INITIAL_MESSAGES);
  };

  const handleUpdateProfile = async (
    name: string,
    email: string
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!firebaseUser) {
      return { ok: false, error: '로그인한 사용자만 정보를 수정할 수 있습니다.' };
    }

    const cleanName = sanitizeName(name);
    const cleanEmail = sanitizeEmail(email);

    await updateProfile(firebaseUser, { displayName: cleanName });

    if (!firebaseUser.emailVerified) {
      setUser((prev) =>
        prev
          ? {
              ...prev,
              name: cleanName,
            }
          : null
      );
      return {
        ok: true,
      };
    }

    const userPath = `users/${firebaseUser.uid}`;
    try {
      await updateDoc(doc(db, 'users', firebaseUser.uid), {
        name: cleanName,
        email: cleanEmail,
        updatedAt: serverTimestamp(),
      });
      setUser((prev) =>
        prev
          ? {
              ...prev,
              name: cleanName,
              email: cleanEmail,
            }
          : null
      );
      return { ok: true };
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, userPath);
    }
  };

  const handleDeleteAccount = async (): Promise<{ ok: boolean; error?: string }> => {
    if (!firebaseUser) {
      return { ok: false, error: '로그인된 계정이 없습니다.' };
    }

    const uid = firebaseUser.uid;
    if (firebaseUser.emailVerified) {
      try {
        const msgSnap = await getDocs(
          query(
            collection(db, 'users', uid, 'messages'),
            where('userId', '==', uid),
            limit(50)
          )
        );
        if (!msgSnap.empty) {
          const batch = writeBatch(db);
          msgSnap.docs.forEach((d) => batch.delete(d.ref));
          await batch.commit();
        }
        await deleteDoc(doc(db, 'users', uid));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${uid}`);
      }
    }

    try {
      await deleteUser(firebaseUser);
    } catch {
      await signOut(auth);
    }
    localStorage.removeItem(LOCAL_MESSAGES_KEY);
    setUser(null);
    setMessages(INITIAL_MESSAGES);
    navigate('home');
    return { ok: true };
  };

  if (currentView === 'login') {
    return (
      <LoginPage
        onNavigate={navigate}
        onEmailLogin={handleEmailLogin}
        onGoogleLogin={handleGoogleLogin}
        onResetPassword={handleResetPassword}
        authLoading={authLoading}
        authError={authError}
        clearAuthError={() => setAuthError(null)}
      />
    );
  }

  if (currentView === 'signup') {
    return (
      <SignUpPage
        onNavigate={navigate}
        onEmailSignUp={handleEmailSignUp}
        onGoogleLogin={handleGoogleLogin}
        authLoading={authLoading}
        authError={authError}
        clearAuthError={() => setAuthError(null)}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <Header
        currentView={currentView}
        onNavigate={navigate}
        user={user}
        onLogout={() => void handleLogout()}
      />

      {currentView === 'home' && <HomePage onNavigate={navigate} />}

      {currentView === 'chatbot' && (
        <ChatbotPage
          messages={messages}
          isSending={isSending}
          error={chatError}
          onSendMessage={handleSendMessage}
          onResetChat={handleResetChat}
        />
      )}

      {currentView === 'userinfo' && (
        <UserInfoPage
          user={user}
          onUpdateProfile={handleUpdateProfile}
          onDeleteAccount={handleDeleteAccount}
          onResendVerification={handleResendVerification}
          onCheckVerification={handleCheckVerification}
          onNavigate={navigate}
        />
      )}

      <Footer onNavigate={navigate} />
    </div>
  );
}
