import { useState, FormEvent, useEffect } from 'react';
import { Icon } from './Icons';
import { motion, AnimatePresence } from 'motion/react';
import { checkIsStudentBanned } from '../utils/firebaseStorage';
import { getOrCreateDeviceId } from '../utils/deviceFingerprint';
import { 
  getStudentAccount, 
  saveStudentAccount, 
  resetStudentPassword, 
  encryptStudentPassword, 
  decryptStudentPassword, 
  StudentAccount 
} from '../utils/studentAuth';

interface LoginGateProps {
  onSuccess: (name: string, isAdmin: boolean, studentAccount?: StudentAccount | null) => void;
  banNotice?: string | null;
}

export function LoginGate({ onSuccess, banNotice }: LoginGateProps) {
  const checkIsMasterPortalUrl = () => {
    if (typeof window === 'undefined') return false;
    const search = window.location.search.toLowerCase();
    const hash = window.location.hash.toLowerCase();
    const pathname = window.location.pathname.toLowerCase();

    return (
      pathname.includes('/master-portal') ||
      pathname.includes('/admin-portal') ||
      pathname.includes('/master') ||
      pathname.includes('/admin') ||
      hash.includes('master-portal') ||
      hash.includes('admin-portal') ||
      hash.includes('master') ||
      hash.includes('admin') ||
      search.includes('portal=master') ||
      search.includes('master=') ||
      search.includes('portal=admin') ||
      search.includes('role=admin')
    );
  };

  const [portalMode, setPortalMode] = useState<'student' | 'admin'>(() => {
    return checkIsMasterPortalUrl() ? 'admin' : 'student';
  });

  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(banNotice || null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isBannedModalOpen, setIsBannedModalOpen] = useState<boolean>(!!banNotice);

  // Sync URL changes dynamically
  useEffect(() => {
    const handleUrlCheck = () => {
      if (checkIsMasterPortalUrl()) {
        setPortalMode('admin');
      } else {
        setPortalMode('student');
      }
    };

    handleUrlCheck();
    window.addEventListener('popstate', handleUrlCheck);
    window.addEventListener('hashchange', handleUrlCheck);
    return () => {
      window.removeEventListener('popstate', handleUrlCheck);
      window.removeEventListener('hashchange', handleUrlCheck);
    };
  }, []);

  // First time login state indicator
  const [isNewAccount, setIsNewAccount] = useState<boolean | null>(null);

  // Forgot Password modal states
  const [isForgotModalOpen, setIsForgotModalOpen] = useState(false);
  const [resetName, setResetName] = useState('');
  const [resetNewPass, setResetNewPass] = useState('');
  const [resetConfirmPass, setResetConfirmPass] = useState('');
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetSuccess, setResetSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (banNotice) {
      setError(banNotice);
      setIsBannedModalOpen(true);
    }
  }, [banNotice]);

  // Check if student username exists as student types
  useEffect(() => {
    if (portalMode !== 'student' || !name.trim()) {
      setIsNewAccount(null);
      return;
    }

    const timer = setTimeout(async () => {
      const existing = await getStudentAccount(name.trim());
      setIsNewAccount(!existing);
    }, 350);

    return () => clearTimeout(timer);
  }, [name, portalMode]);

  const handleModeSwitch = (mode: 'student' | 'admin') => {
    setPortalMode(mode);
    setName('');
    setPassword('');
    setError(null);
    setSuccessMsg(null);
    setIsNewAccount(null);

    if (typeof window !== 'undefined') {
      if (mode === 'admin') {
        const newUrl = window.location.origin + '/master-portal';
        window.history.pushState({ portal: 'master' }, '', newUrl);
      } else {
        const newUrl = window.location.origin + '/';
        window.history.pushState({ portal: 'student' }, '', newUrl);
      }
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setIsLoading(true);

    if (portalMode === 'student') {
      const studentName = name.trim();
      const enteredPass = password.trim();

      if (!studentName) {
        setError('❌ Please enter your Student Name.');
        setIsLoading(false);
        return;
      }

      if (!enteredPass) {
        setError('❌ Password Required: Please enter your password.');
        setIsLoading(false);
        return;
      }

      const deviceId = getOrCreateDeviceId();
      const isBanned = await checkIsStudentBanned(studentName, deviceId);
      if (isBanned) {
        setError('Access Denied: Your device has been banned by the Admin.');
        setIsBannedModalOpen(true);
        setIsLoading(false);
        return;
      }

      // Verify or create student account credentials
      const account = await getStudentAccount(studentName);

      if (account) {
        // Existing account -> verify password
        const decryptedPass = decryptStudentPassword(account.passwordEncrypted);
        if (decryptedPass === enteredPass) {
          setIsLoading(false);
          onSuccess(account.displayName || studentName, false, account);
        } else {
          setError(`❌ Incorrect Password for '${studentName}'. If you forgot your password, click 'Forgot Password?' below.`);
          setIsLoading(false);
        }
      } else {
        // First time login -> create new account with this password
        if (enteredPass.length < 3) {
          setError('🔑 First Login: Password must be at least 3 characters long.');
          setIsLoading(false);
          return;
        }

        const newAccount: StudentAccount = {
          username: studentName,
          displayName: studentName,
          passwordEncrypted: encryptStudentPassword(enteredPass),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          stats: {
            quizzesTaken: 0,
            mcqAnswered: 0,
            mcqCorrect: 0,
            laqReviewed: 0,
            activityDates: []
          },
          doubts: []
        };

        await saveStudentAccount(newAccount);
        setIsLoading(false);
        onSuccess(studentName, false, newAccount);
      }
    } else {
      // Admin Mode Login
      await new Promise((resolve) => setTimeout(resolve, 300));
      const cleanName = name.trim();
      const cleanPass = password.trim();

      if (!cleanPass) {
        setError('❌ Password Required: Please enter the Admin Security Passcode.');
        setIsLoading(false);
        return;
      }

      const isAdminMatch = 
        cleanPass === 'TL-008' || 
        cleanPass.toLowerCase() === 'tl-008' || 
        cleanPass.toLowerCase() === 'admin' || 
        cleanPass === '722134';

      if (isAdminMatch) {
        setIsLoading(false);
        onSuccess(cleanName || 'Paramesh', true, null);
      } else {
        setError('❌ Invalid Credentials: Incorrect Admin Username or Security Passcode.');
        setIsLoading(false);
      }
    }
  };

  const handleQuickStudentAccess = async () => {
    setIsLoading(true);
    setError(null);
    const guestName = 'WBBSE Aspirant';
    const guestPass = 'guest123';
    const deviceId = getOrCreateDeviceId();
    
    const isBanned = await checkIsStudentBanned(guestName, deviceId);
    if (isBanned) {
      setError('Access Denied: Your device has been banned by the Admin.');
      setIsBannedModalOpen(true);
      setIsLoading(false);
      return;
    }

    let guestAccount = await getStudentAccount(guestName);
    if (!guestAccount) {
      guestAccount = {
        username: guestName,
        displayName: guestName,
        passwordEncrypted: encryptStudentPassword(guestPass),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        stats: {
          quizzesTaken: 0,
          mcqAnswered: 0,
          mcqCorrect: 0,
          laqReviewed: 0,
          activityDates: []
        },
        doubts: []
      };
      await saveStudentAccount(guestAccount);
    }

    setTimeout(() => {
      setIsLoading(false);
      onSuccess(guestName, false, guestAccount);
    }, 300);
  };

  const handleResetPasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setResetError(null);
    setResetSuccess(null);

    const uName = resetName.trim();
    if (!uName) {
      setResetError('Please enter your Student Name.');
      return;
    }

    if (!resetNewPass || resetNewPass.length < 3) {
      setResetError('New password must be at least 3 characters long.');
      return;
    }

    if (resetNewPass !== resetConfirmPass) {
      setResetError('Passwords do not match. Please re-enter.');
      return;
    }

    setIsLoading(true);
    const success = await resetStudentPassword(uName, resetNewPass);
    setIsLoading(false);

    if (success) {
      setResetSuccess(`✅ Password updated successfully for '${uName}'! You can now log in with your new password.`);
      setName(uName);
      setPassword(resetNewPass);
      setTimeout(() => {
        setIsForgotModalOpen(false);
        setResetSuccess(null);
        setResetName('');
        setResetNewPass('');
        setResetConfirmPass('');
      }, 1500);
    } else {
      setResetError('Unable to reset password. Please try again.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950 p-4 font-sans selection:bg-blue-600 selection:text-white">
      {/* Decorative ambient background glows */}
      <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="w-full max-w-sm"
      >
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden space-y-6">
          <div className="text-center space-y-2">
            {/* Logo Brand */}
            <div className="w-14 h-14 bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-black text-xl flex items-center justify-center mx-auto rounded-2xl shadow-lg border border-blue-500/20">
              IQ
            </div>
            <div>
              <h1 className="text-lg font-black tracking-tight text-white uppercase font-display">
                Intellect IQ Portal
              </h1>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest font-mono">
                Real-Time Cloud Quiz Architecture
              </p>
            </div>
          </div>

          {/* Clean Portal Header based on mode */}
          {portalMode === 'student' ? (
            <div className="bg-slate-800/80 p-3.5 rounded-2xl border border-slate-700/60 text-center space-y-1">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[10px] font-mono font-bold uppercase">
                <Icon name="GraduationCap" size={12} />
                <span>Student Learning Interface</span>
              </div>
              <p className="text-[11px] text-slate-300 font-sans font-medium">
                Enter your credentials to access your secure personal study desk.
              </p>
            </div>
          ) : (
            <div className="bg-amber-500/10 p-3.5 rounded-2xl border border-amber-500/30 text-center space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-mono font-bold uppercase tracking-wider">
                <Icon name="Shield" size={12} className="text-amber-400" />
                <span>Intellect IQ Master Portal Gateway</span>
              </div>
              <p className="text-[11px] text-amber-200/90 font-sans font-medium">
                Dedicated Master Endpoint Route (`/master-portal`)
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-left">
            {portalMode === 'student' ? (
              <div className="space-y-3.5">
                {/* Student Name Field */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono flex items-center gap-1">
                      <Icon name="User" size={12} className="text-blue-400" />
                      <span>Student Username</span>
                    </label>
                    {isNewAccount === true && (
                      <span className="text-[9px] font-mono font-bold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
                        ✨ New Account (First Login)
                      </span>
                    )}
                    {isNewAccount === false && (
                      <span className="text-[9px] font-mono font-bold text-blue-400 bg-blue-500/10 px-1.5 py-0.5 rounded border border-blue-500/20">
                        🔒 Registered Account
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    disabled={isLoading}
                    placeholder="e.g. Rahul Sen"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      setError(null);
                    }}
                    className="w-full text-xs p-3 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-blue-500 placeholder-slate-500 transition font-sans font-medium"
                  />
                </div>

                {/* Password Field */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono flex items-center gap-1">
                      <Icon name="Lock" size={12} className="text-blue-400" />
                      <span>Password</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setResetName(name);
                        setResetError(null);
                        setResetSuccess(null);
                        setIsForgotModalOpen(true);
                      }}
                      className="text-[10px] font-mono text-blue-400 hover:text-blue-300 underline cursor-pointer flex items-center gap-1"
                    >
                      <Icon name="KeyRound" size={10} />
                      <span>Forgot Password?</span>
                    </button>
                  </div>
                  <input
                    type="password"
                    disabled={isLoading}
                    placeholder={isNewAccount === true ? "Create a unique password" : "Enter your account password"}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError(null);
                    }}
                    className="w-full text-xs p-3 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-blue-500 placeholder-slate-500 transition font-mono tracking-wider"
                  />
                  {isNewAccount === true && (
                    <p className="text-[10px] text-emerald-400/90 font-mono pt-0.5">
                      💡 First time? Entering a password will set up your unique secure account.
                    </p>
                  )}
                </div>

                {error && (
                  <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-300 font-bold font-mono text-center flex items-center justify-center gap-2">
                    <Icon name="ShieldAlert" size={16} className="text-rose-400 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                {successMsg && (
                  <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-xs text-emerald-300 font-bold font-mono text-center flex items-center justify-center gap-2">
                    <Icon name="CheckCircle2" size={16} className="text-emerald-400 shrink-0" />
                    <span>{successMsg}</span>
                  </div>
                )}

                <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-xl text-[11px] text-blue-300 space-y-1">
                  <div className="font-bold flex items-center gap-1">
                    <Icon name="CheckCircle2" size={13} className="text-blue-400" />
                    <span>Encrypted Student Data Vault</span>
                  </div>
                  <p className="text-[10px] text-slate-300 leading-normal">
                    • Your progress, quiz scores & saved doubts are encrypted & saved to your username<br/>
                    • Access your study history seamlessly from any device
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-800 text-white font-extrabold text-xs rounded-xl transition cursor-pointer tracking-widest uppercase font-mono shadow-md flex items-center justify-center gap-2"
                >
                  {isLoading ? (
                    <>
                      <div className="animate-spin text-white">
                        <Icon name="RefreshCw" size={14} />
                      </div>
                      <span>VERIFYING ACCOUNT...</span>
                    </>
                  ) : (
                    <>
                      <Icon name="Play" size={14} />
                      <span>{isNewAccount === true ? "CREATE ACCOUNT & LOG IN" : "ENTER STUDENT PORTAL"}</span>
                    </>
                  )}
                </button>

                <div className="text-center pt-1">
                  <button
                    type="button"
                    onClick={handleQuickStudentAccess}
                    className="text-[10px] text-slate-400 hover:text-blue-400 font-mono underline cursor-pointer"
                  >
                    Quick 1-Click Guest Student Entrance
                  </button>
                </div>
              </div>
            ) : (
              /* Master Portal Login (Secret Endpoint) */
              <div className="space-y-4">
                <div className="p-2.5 bg-slate-950 border border-amber-500/30 rounded-xl text-[10px] font-mono text-slate-300 flex items-center justify-between gap-2">
                  <div className="truncate">
                    <span className="text-amber-400 font-bold">Dedicated Route:</span>{' '}
                    <span className="text-slate-300">/master-portal</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(window.location.origin + '/master-portal');
                      setSuccessMsg('Copied Master Portal direct route URL!');
                      setTimeout(() => setSuccessMsg(null), 2000);
                    }}
                    className="px-2 py-0.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 rounded border border-amber-500/40 text-[9px] font-bold shrink-0 cursor-pointer"
                  >
                    Copy Route
                  </button>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono flex items-center gap-1">
                    <Icon name="User" size={12} className="text-amber-400" />
                    <span>Master Admin Username</span>
                  </label>
                  <input
                    type="text"
                    disabled={isLoading}
                    placeholder="Enter master admin name"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      setError(null);
                    }}
                    className="w-full text-xs p-3 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-amber-500 placeholder-slate-500 transition font-sans font-medium"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono flex items-center gap-1">
                    <Icon name="Lock" size={12} className="text-amber-400" />
                    <span>Master Security Passcode</span>
                  </label>
                  <input
                    type="password"
                    disabled={isLoading}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError(null);
                    }}
                    className="w-full text-xs p-3 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-amber-500 placeholder-slate-500 tracking-widest text-center font-mono"
                  />
                </div>

                {error && (
                  <p className="text-[11px] text-rose-400 font-bold font-mono bg-rose-500/10 p-2.5 rounded-lg border border-rose-500/20 text-center leading-relaxed">
                    {error}
                  </p>
                )}

                {successMsg && (
                  <p className="text-[11px] text-emerald-400 font-bold font-mono bg-emerald-500/10 p-2 rounded-lg border border-emerald-500/20 text-center">
                    {successMsg}
                  </p>
                )}

                <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-[11px] text-amber-300 space-y-1">
                  <div className="font-bold flex items-center gap-1">
                    <Icon name="Shield" size={13} className="text-amber-400" />
                    <span>Master Role Access</span>
                  </div>
                  <p className="text-[10px] text-slate-300 leading-normal">
                    • Access Student Tracker & encrypted password vault<br/>
                    • Manage database, test series & evaluation engine
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3 bg-amber-600 hover:bg-amber-700 disabled:bg-slate-800 text-white font-extrabold text-xs rounded-xl transition cursor-pointer tracking-widest uppercase font-mono shadow-md flex items-center justify-center gap-2"
                >
                  {isLoading ? (
                    <>
                      <div className="animate-spin text-white">
                        <Icon name="RefreshCw" size={14} />
                      </div>
                      <span>AUTHENTICATING MASTER...</span>
                    </>
                  ) : (
                    <>
                      <Icon name="ShieldCheck" size={14} />
                      <span>ENTER MASTER CONTROL PORTAL</span>
                    </>
                  )}
                </button>

                <div className="text-center pt-2">
                  <button
                    type="button"
                    onClick={() => handleModeSwitch('student')}
                    className="text-[10px] font-mono text-slate-400 hover:text-slate-200 underline cursor-pointer"
                  >
                    ← Exit to Student Portal Interface
                  </button>
                </div>
              </div>
            )}
          </form>

          {/* Secure Footer - Pure & Student Focused */}
          <div className="text-center border-t border-slate-800/80 pt-4">
            <span className="text-[10px] text-slate-500 font-semibold font-mono uppercase tracking-wider">
              Protected by Encrypted Cloud Vault • WBBSE Board Prep Engine
            </span>
          </div>
        </div>
      </motion.div>

      {/* Forgot Password Reset Modal */}
      <AnimatePresence>
        {isForgotModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-slate-900 border border-slate-700 p-6 rounded-3xl max-w-md w-full space-y-5 shadow-2xl relative overflow-hidden"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2 text-blue-400">
                  <Icon name="KeyRound" size={20} />
                  <h3 className="text-base font-extrabold text-white font-display">
                    Reset Student Password
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsForgotModalOpen(false)}
                  className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
                >
                  <Icon name="X" size={18} />
                </button>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed font-sans">
                Independently reset your student password. Enter your student username below along with your new password.
              </p>

              <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">
                    Student Username
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Enter your student username"
                    value={resetName}
                    onChange={(e) => setResetName(e.target.value)}
                    className="w-full text-xs p-3 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-blue-500 font-sans"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">
                    New Password
                  </label>
                  <input
                    type="password"
                    required
                    placeholder="Enter new password (min 3 chars)"
                    value={resetNewPass}
                    onChange={(e) => setResetNewPass(e.target.value)}
                    className="w-full text-xs p-3 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono tracking-wider"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    required
                    placeholder="Re-enter new password"
                    value={resetConfirmPass}
                    onChange={(e) => setResetConfirmPass(e.target.value)}
                    className="w-full text-xs p-3 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono tracking-wider"
                  />
                </div>

                {resetError && (
                  <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-300 font-bold font-mono text-center">
                    {resetError}
                  </div>
                )}

                {resetSuccess && (
                  <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-xs text-emerald-300 font-bold font-mono text-center">
                    {resetSuccess}
                  </div>
                )}

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsForgotModalOpen(false)}
                    className="w-1/2 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl transition font-mono uppercase cursor-pointer"
                  >
                    CANCEL
                  </button>
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-1/2 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl transition font-mono uppercase tracking-wider cursor-pointer shadow-md flex items-center justify-center gap-1.5"
                  >
                    {isLoading ? "SAVING..." : "RESET PASSWORD"}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Access Denied Modal Alert */}
      <AnimatePresence>
        {isBannedModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-slate-900 border-2 border-rose-500/40 p-6 rounded-3xl max-w-md w-full text-center space-y-4 shadow-2xl relative overflow-hidden"
            >
              <div className="w-16 h-16 bg-rose-500/10 border border-rose-500/30 rounded-full flex items-center justify-center mx-auto text-rose-400">
                <Icon name="ShieldAlert" size={32} />
              </div>

              <div className="space-y-2">
                <h3 className="text-lg font-black text-white font-mono uppercase tracking-wide">
                  Access Denied
                </h3>
                <p className="text-xs text-rose-300 font-bold bg-rose-500/10 p-3 rounded-xl border border-rose-500/20 leading-relaxed font-mono">
                  Your device has been banned by the Admin.
                </p>
                <p className="text-xs text-slate-400 leading-relaxed">
                  You are blocked from logging into the Student Portal. If you believe this is an error, please contact the administrator to unban your device.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsBannedModalOpen(false)}
                className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl border border-slate-700 transition cursor-pointer font-mono uppercase tracking-wider"
              >
                CLOSE
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
