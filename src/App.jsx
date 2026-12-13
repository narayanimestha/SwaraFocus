import React, { useState, useEffect, useRef } from "react";
import {
  Play, Pause, RotateCcw, Check, Volume2, VolumeX, Users,
  Sparkles, CloudRain, Sun, Sunset, Moon, Flower2, UserCheck, X,
  HelpCircle, Trash2, Pencil, EyeOff
} from "lucide-react";
import { initializeApp } from "firebase/app";
import {
  getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  updateProfile, signOut, onAuthStateChanged
} from "firebase/auth";
import {
  getFirestore, doc, setDoc, getDoc, onSnapshot, serverTimestamp
} from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyD0pIIuQzTWgp57CFbSIYLYucwMm3di5qI",
  authDomain: "advocate-demo-nara.firebaseapp.com",
  projectId: "advocate-demo-nara",
  storageBucket: "advocate-demo-nara.firebasestorage.app",
  messagingSenderId: "416986604424",
  appId: "1:416986604424:web:b54354e1a780ce5b54503d"
};

let auth = null;
let db = null;
try {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
} catch (e) {
  console.warn("Firebase offline mode:", e);
}

const SCENES = {
  dawn: {
    id: "dawn",
    label: "Pratah • Dawn",
    icon: Sun,
    bg: "bg-[#FAF6F0] text-[#4A2E1B]",
    card: "bg-white/85 border-[#4A2E1B]/10",
    accent: "#D96B38",
    sky: ["#F6C88F", "#FCE1B6", "#F5B971"],
    orb: "#FFF8E6",
    hills: ["#D59A62", "#BC814B"],
    wall: "#BA7E49",
    table: "#8C5830",
    tableTrim: "#6B3F1E",
    effect: "motes",
    defaultRaga: "Raga Bhupali"
  },
  monsoon: {
    id: "monsoon",
    label: "Varsha • Monsoon",
    icon: CloudRain,
    bg: "bg-[#1B242B] text-[#E6EEF2]",
    card: "bg-[#232F38]/90 border-sky-200/10",
    accent: "#4EA8DE",
    sky: ["#1E2D38", "#2F4554", "#456273"],
    orb: "#CBD5E1",
    hills: ["#243842", "#1B2B33"],
    wall: "#2B3A45",
    table: "#3D2B22",
    tableTrim: "#281B14",
    effect: "rain",
    defaultRaga: "Raga Bhimpalasi"
  },
  dusk: {
    id: "dusk",
    label: "Sandhya • Dusk",
    icon: Sunset,
    bg: "bg-[#26171E] text-[#F7E6E1]",
    card: "bg-[#331F28]/90 border-rose-200/10",
    accent: "#E06D53",
    sky: ["#3B1D36", "#8C3B4A", "#E07A5F"],
    orb: "#FFD166",
    hills: ["#4A2538", "#331826"],
    wall: "#42212E",
    table: "#381D1A",
    tableTrim: "#24110F",
    effect: "motes",
    defaultRaga: "Raga Yaman"
  },
  night: {
    id: "night",
    label: "Ratri • Midnight",
    icon: Moon,
    bg: "bg-[#141724] text-[#ECEEF8]",
    card: "bg-[#1D2235]/90 border-indigo-200/10",
    accent: "#818CF8",
    sky: ["#0B0E1A", "#161D36", "#252F54"],
    orb: "#FDE68A",
    hills: ["#1A223D", "#12182E"],
    wall: "#252136",
    table: "#291D18",
    tableTrim: "#19110E",
    effect: "stars",
    defaultRaga: "Raga Darbari"
  },
  spring: {
    id: "spring",
    label: "Basant • Blossom",
    icon: Flower2,
    bg: "bg-[#F3F7F2] text-[#243B2B]",
    card: "bg-white/85 border-[#243B2B]/10",
    accent: "#3D8B63",
    sky: ["#CBE5D4", "#E6F3EA", "#F7E9C8"],
    orb: "#FFFDF5",
    hills: ["#8FB99C", "#6E9E7E"],
    wall: "#7C634B",
    table: "#7D5233",
    tableTrim: "#5B3921",
    effect: "petals",
    defaultRaga: "Raga Yaman"
  }
};

const STILL_DARK_SCENE = {
  bg: "bg-[#0E1116] text-[#E5E7EB]",
  card: "bg-[#161B22] border-white/10",
  accent: "#60A5FA"
};

const RAGAS = {
  "Raga Darbari": { notes: [146.83, 130.81, 116.54, 98.0, 116.54, 130.81, 155.56, 146.83], tempo: 2400, mood: "Midnight Deep" },
  "Raga Yaman": { notes: [246.94, 293.66, 329.63, 369.99, 392.0, 440.0, 493.88, 523.25], tempo: 1800, mood: "Evening Warmth" },
  "Raga Bhupali": { notes: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 440.0, 392.0], tempo: 1550, mood: "Morning Clarity" },
  "Raga Bhimpalasi": { notes: [233.08, 261.63, 311.13, 349.23, 392.0, 466.16, 523.25, 392.0], tempo: 2000, mood: "Monsoon Soul" }
};

const DEFAULT_GOALS = ["Deep Revision", "Coding Sprint", "Reading & Notes", "Problem Solving"];
const todayKey = (offsetDays = 0) =>
  new Date(Date.now() + offsetDays * 86400000).toISOString().slice(0, 10);

function computeNextStreak(prevStats, targetDateStr) {
  const last = prevStats.lastStudyDate;
  if (!last) return 1;
  if (last === targetDateStr) return Math.max(1, prevStats.streak || 1);
  const diffDays = Math.round(
    (new Date(`${targetDateStr}T00:00:00Z`) - new Date(`${last}T00:00:00Z`)) / 86400000
  );
  if (diffDays === 1) return Math.max(1, prevStats.streak || 1) + 1;
  if (diffDays > 1) return 1;
  return Math.max(1, prevStats.streak || 1);
}

function BlossomFlower({ cx, cy, scale = 0.65, color = "#F9A8D4", className = "" }) {
  return (
    <g className={className}>
      <g transform={`translate(${cx}, ${cy}) scale(${scale})`}>
        {[0, 72, 144, 216, 288].map((deg) => (
          <ellipse
            key={deg}
            cx="0"
            cy="-4.2"
            rx="2.3"
            ry="3.8"
            fill={color}
            opacity="0.88"
            transform={`rotate(${deg})`}
          />
        ))}
        <circle cx="0" cy="0" r="1.6" fill="#FEF08A" />
      </g>
    </g>
  );
}

export default function App() {
  const [sceneKey, setSceneKey] = useState("dawn");
  const [stillMode, setStillMode] = useState(false);
  const baseScene = SCENES[sceneKey];
  const scene = stillMode
    ? { ...baseScene, bg: STILL_DARK_SCENE.bg, card: STILL_DARK_SCENE.card, accent: STILL_DARK_SCENE.accent }
    : baseScene;

  // Auth & Modals
  const [user, setUser] = useState(null);
  const [displayName, setDisplayName] = useState("Guest");
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [authMode, setAuthMode] = useState("signup");
  const [usernameInput, setUsernameInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [authError, setAuthError] = useState("");
  const [authBusy, setAuthBusy] = useState(false);

  // Timer, Custom Time & Goals
  const [tab, setTab] = useState("focus");
  const [mode, setMode] = useState("Pomodoro");
  const [customMins, setCustomMins] = useState(35);
  const [totalSec, setTotalSec] = useState(25 * 60);
  const [remSec, setRemSec] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const endTimeRef = useRef(null);

  const [goals, setGoals] = useState(DEFAULT_GOALS);
  const [currentGoal, setCurrentGoal] = useState(DEFAULT_GOALS[0]);
  const [newGoalText, setNewGoalText] = useState("");
  const [editingTarget, setEditingTarget] = useState(false);
  const [targetInput, setTargetInput] = useState(120);

  // Stats (Per-User Isolated)
  const [stats, setStats] = useState({
    date: todayKey(),
    lastStudyDate: null,
    dailyTarget: 120,
    minutesToday: 0,
    sessionsToday: 0,
    streak: 1,
    history: []
  });

  // Audio State + Refs
  const [selectedRaga, setSelectedRaga] = useState("Raga Bhupali");
  const [isAudioOn, setIsAudioOn] = useState(false);
  const [volRaga, setVolRaga] = useState(75);
  const [volRain, setVolRain] = useState(25);
  const [volBreeze, setVolBreeze] = useState(35);

  const ragaRef = useRef(selectedRaga);
  const volRagaRef = useRef(volRaga);
  const volRainRef = useRef(volRain);
  const volBreezeRef = useRef(volBreeze);
  ragaRef.current = selectedRaga;
  volRagaRef.current = volRaga;
  volRainRef.current = volRain;
  volBreezeRef.current = volBreeze;

  const audioRef = useRef({
    ctx: null,
    masterOut: null,
    tanpuraGain: null,
    rainGain: null,
    breezeGain: null,
    loopId: null,
    step: 0
  });

  // Sabha Room State (6-digit code)
  const [roomInput, setRoomInput] = useState("");
  const [roomCode, setRoomCode] = useState(null);
  const [roomMembers, setRoomMembers] = useState({});
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    const seen = localStorage.getItem("sf_seen_guide");
    if (!seen) {
      setShowGuideModal(true);
      localStorage.setItem("sf_seen_guide", "1");
    }
  }, []);

  const loadLocal = (uid = "guest") => {
    const rawStats = JSON.parse(localStorage.getItem(`sf_stats_${uid}`) || "null");
    const dailyTarget = rawStats?.dailyTarget || 120;
    setTargetInput(dailyTarget);

    if (rawStats) {
      const isToday = rawStats.date === todayKey();
      setStats({
        date: todayKey(),
        lastStudyDate: rawStats.lastStudyDate || null,
        dailyTarget,
        minutesToday: isToday ? rawStats.minutesToday || 0 : 0,
        sessionsToday: isToday ? rawStats.sessionsToday || 0 : 0,
        streak: Math.max(1, rawStats.streak || 1),
        history: Array.isArray(rawStats.history) ? rawStats.history.slice(0, 30) : []
      });
    } else {
      setStats({
        date: todayKey(),
        lastStudyDate: null,
        dailyTarget: 120,
        minutesToday: 0,
        sessionsToday: 0,
        streak: 1,
        history: []
      });
    }

    const rawGoals = JSON.parse(localStorage.getItem(`sf_goals_${uid}`) || "null");
    if (Array.isArray(rawGoals)) {
      setGoals(rawGoals);
      setCurrentGoal(rawGoals[0] || "Deep Revision");
    } else {
      setGoals(DEFAULT_GOALS);
      setCurrentGoal(DEFAULT_GOALS[0]);
    }
  };

  useEffect(() => {
    loadLocal("guest");
    if (!auth) return;
    return onAuthStateChanged(auth, async (u) => {
      if (u && !u.isAnonymous) {
        setUser(u);
        const name = u.displayName || u.email?.split("@")[0] || "Friend";
        setDisplayName(name);
        loadLocal(u.uid);
        if (db) {
          const snap = await getDoc(doc(db, "users", u.uid)).catch(() => null);
          if (snap?.exists() && snap.data().stats) {
            const cloud = snap.data().stats;
            const local = JSON.parse(localStorage.getItem(`sf_stats_${u.uid}`) || "null");
            const bestStreak = Math.max(1, cloud.streak || 1, local?.streak || 1);
            setStats((prev) => ({
              ...prev,
              ...cloud,
              streak: bestStreak,
              lastStudyDate: cloud.lastStudyDate || local?.lastStudyDate || null
            }));
          }
        }
      } else {
        setUser(null);
        setDisplayName("Guest");
        loadLocal("guest");
      }
    });
  }, []);

  const saveProgress = async (nextStats, nextGoals = goals) => {
    const uid = user?.uid || "guest";
    localStorage.setItem(`sf_stats_${uid}`, JSON.stringify(nextStats));
    localStorage.setItem(`sf_goals_${uid}`, JSON.stringify(nextGoals));
    if (db && user) {
      setDoc(
        doc(db, "users", user.uid),
        { username: displayName, stats: nextStats, updatedAt: serverTimestamp() },
        { merge: true }
      ).catch(() => {});
    }
  };

  useEffect(() => {
    if (!isRunning) return;
    const id = setInterval(() => {
      const left = Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000));
      setRemSec(left);
      if (left <= 0) {
        handleCompleteSession();
      }
    }, 500);
    return () => clearInterval(id);
  }, [isRunning]);

  const applyMinutes = (mins, nextMode) => {
    const cleanMins = Math.max(1, Math.min(240, Number(mins) || 25));
    setMode(nextMode);
    setTotalSec(cleanMins * 60);
    setIsRunning(false);
    endTimeRef.current = null;
    setRemSec(cleanMins * 60);
  };

  const toggleTimer = () => {
    if (isRunning) {
      setIsRunning(false);
      endTimeRef.current = null;
    } else {
      endTimeRef.current = Date.now() + remSec * 1000;
      setIsRunning(true);
    }
  };

  const resetTimer = (secs = totalSec) => {
    setIsRunning(false);
    endTimeRef.current = null;
    setRemSec(secs);
  };

  const recordSessionForDate = (sessionDateStr, earnedMins) => {
    const today = todayKey();
    const isTargetToday = sessionDateStr === today;
    const nextStreak = computeNextStreak(stats, sessionDateStr);

    const nextStats = {
      ...stats,
      date: today,
      lastStudyDate: sessionDateStr,
      streak: nextStreak,
      minutesToday: isTargetToday ? (stats.date === today ? stats.minutesToday : 0) + earnedMins : stats.minutesToday,
      sessionsToday: isTargetToday ? (stats.date === today ? stats.sessionsToday : 0) + 1 : stats.sessionsToday,
      history: [
        {
          goal: currentGoal,
          mins: earnedMins,
          date: sessionDateStr,
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        },
        ...(stats.history || []).slice(0, 29)
      ]
    };
    setStats(nextStats);
    saveProgress(nextStats);
  };

  const handleCompleteSession = () => {
    const elapsed = totalSec - remSec;
    setIsRunning(false);
    endTimeRef.current = null;
    const earned = Math.max(1, Math.round((elapsed > 0 ? elapsed : totalSec) / 60));

    if (mode !== "Chai Break") {
      recordSessionForDate(todayKey(), earned);
    }
    setRemSec(totalSec);
  };

  const handleAddGoal = () => {
    const v = newGoalText.trim();
    if (!v) return;
    if (!goals.includes(v)) {
      const next = [v, ...goals];
      setGoals(next);
      setCurrentGoal(v);
      saveProgress(stats, next);
    } else {
      setCurrentGoal(v);
    }
    setNewGoalText("");
  };

  const handleDeleteGoal = (goalToRemove) => {
    const next = goals.filter((g) => g !== goalToRemove);
    setGoals(next);
    if (currentGoal === goalToRemove) {
      setCurrentGoal(next[0] || "General Focus");
    }
    saveProgress(stats, next);
  };

  const handleSaveTarget = () => {
    const cleanTarget = Math.max(5, Math.min(720, Number(targetInput) || 120));
    const nextStats = { ...stats, dailyTarget: cleanTarget };
    setTargetInput(cleanTarget);
    setStats(nextStats);
    setEditingTarget(false);
    saveProgress(nextStats);
  };

  const ensureAudioGraph = () => {
    const a = audioRef.current;
    if (a.ctx) return a;

    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx = new Ctx();

    const masterOut = ctx.createGain();
    masterOut.gain.value = 0.92;

    const delay = ctx.createDelay();
    delay.delayTime.value = 0.36;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.25;
    delay.connect(feedback);
    feedback.connect(delay);

    masterOut.connect(ctx.destination);
    masterOut.connect(delay);
    delay.connect(ctx.destination);

    const tanpuraGain = ctx.createGain();
    tanpuraGain.gain.value = (volRagaRef.current / 100) * 0.12;
    tanpuraGain.connect(masterOut);
    [130.81, 196.0].forEach((freq) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq;
      osc.connect(tanpuraGain);
      osc.start();
    });

    const bufLen = ctx.sampleRate * 3;
    const rainBuf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const rainData = rainBuf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) rainData[i] = Math.random() * 2 - 1;

    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = rainBuf;
    rainSrc.loop = true;
    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = "bandpass";
    rainFilter.frequency.value = 1100;
    rainFilter.Q.value = 0.7;
    const rainGain = ctx.createGain();
    rainGain.gain.value = (volRainRef.current / 100) * 0.24;
    rainSrc.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(ctx.destination);
    rainSrc.start();

    const breezeLen = ctx.sampleRate * 6;
    const breezeBuf = ctx.createBuffer(1, breezeLen, ctx.sampleRate);
    const breezeData = breezeBuf.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < breezeLen; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.04 * white) / 1.04;
      const gust = 0.55 + 0.45 * Math.sin((2 * Math.PI * i) / breezeLen);
      breezeData[i] = lastOut * 3.2 * gust;
    }

    const breezeSrc = ctx.createBufferSource();
    breezeSrc.buffer = breezeBuf;
    breezeSrc.loop = true;

    const breezeFilter = ctx.createBiquadFilter();
    breezeFilter.type = "bandpass";
    breezeFilter.frequency.value = 340;
    breezeFilter.Q.value = 1.2;

    const lfo = ctx.createOscillator();
    lfo.type = "sine";
    lfo.frequency.value = 0.16;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 130;
    lfo.connect(lfoGain);
    lfoGain.connect(breezeFilter.frequency);
    lfo.start();

    const breezeGain = ctx.createGain();
    breezeGain.gain.value = (volBreezeRef.current / 100) * 0.65;
    breezeSrc.connect(breezeFilter);
    breezeFilter.connect(breezeGain);
    breezeGain.connect(ctx.destination);
    breezeSrc.start();

    a.ctx = ctx;
    a.masterOut = masterOut;
    a.tanpuraGain = tanpuraGain;
    a.rainGain = rainGain;
    a.breezeGain = breezeGain;
    return a;
  };

  const playNextNote = () => {
    const a = audioRef.current;
    if (!a.ctx || a.ctx.state !== "running") return;
    const ragaObj = RAGAS[ragaRef.current] || RAGAS["Raga Bhupali"];
    const freq = ragaObj.notes[a.step % ragaObj.notes.length];
    a.step += 1;

    const now = a.ctx.currentTime;
    const osc = a.ctx.createOscillator();
    const overtone = a.ctx.createOscillator();
    const filter = a.ctx.createBiquadFilter();
    const env = a.ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);
    overtone.type = "sine";
    overtone.frequency.setValueAtTime(freq * 2, now);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(920, now);
    filter.frequency.exponentialRampToValueAtTime(380, now + ragaObj.tempo / 1000);

    const volScale = volRagaRef.current / 100;
    const peak = volScale <= 0.01 ? 0.0001 : volScale * 0.3;
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + 0.25);
    env.gain.exponentialRampToValueAtTime(0.0001, now + (ragaObj.tempo / 1000) * 1.25);

    osc.connect(filter);
    overtone.connect(filter);
    filter.connect(env);
    env.connect(a.masterOut);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + (ragaObj.tempo / 1000) * 1.3);
    overtone.stop(now + (ragaObj.tempo / 1000) * 1.3);
  };

  const scheduleRagaLoop = (ragaName) => {
    const a = audioRef.current;
    if (a.loopId) clearInterval(a.loopId);
    const tempo = (RAGAS[ragaName] || RAGAS["Raga Bhupali"]).tempo;
    playNextNote();
    a.loopId = setInterval(playNextNote, tempo);
  };

  const startOrSwitchRaga = async (ragaName, forcePlay = false) => {
    const a = ensureAudioGraph();
    if (isAudioOn && !forcePlay && ragaName === ragaRef.current) {
      if (a.loopId) clearInterval(a.loopId);
      await a.ctx.suspend();
      setIsAudioOn(false);
      return;
    }

    ragaRef.current = ragaName;
    setSelectedRaga(ragaName);
    if (a.ctx.state === "suspended") {
      await a.ctx.resume();
    }
    a.step = 0;
    setIsAudioOn(true);
    scheduleRagaLoop(ragaName);
  };

  const toggleAudioPlayPause = async () => {
    const a = ensureAudioGraph();
    if (isAudioOn) {
      if (a.loopId) clearInterval(a.loopId);
      await a.ctx.suspend();
      setIsAudioOn(false);
    } else {
      if (a.ctx.state === "suspended") {
        await a.ctx.resume();
      }
      setIsAudioOn(true);
      scheduleRagaLoop(ragaRef.current);
    }
  };

  useEffect(() => {
    const a = audioRef.current;
    if (a.tanpuraGain) a.tanpuraGain.gain.value = (volRaga / 100) * 0.12;
    if (a.rainGain) a.rainGain.gain.value = (volRain / 100) * 0.24;
    if (a.breezeGain) a.breezeGain.gain.value = (volBreeze / 100) * 0.65;
  }, [volRaga, volRain, volBreeze]);

  useEffect(() => {
    return () => {
      if (audioRef.current.loopId) clearInterval(audioRef.current.loopId);
    };
  }, []);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const codeFromUrl = params
      .get("room")
      ?.trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 6);

    if (codeFromUrl) {
      setRoomInput(codeFromUrl);
      setTab("studio");
      if (user) {
        joinRoom(codeFromUrl);
      }
    }
  }, [user]);

  const handleSceneChange = (key) => {
    setSceneKey(key);
    const nextRaga = SCENES[key].defaultRaga;
    setSelectedRaga(nextRaga);
    ragaRef.current = nextRaga;
    if (key === "monsoon" && volRain < 50) setVolRain(60);
    if (isAudioOn) {
      scheduleRagaLoop(nextRaga);
    }
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError("");
    setAuthBusy(true);
    try {
      if (!auth) throw new Error("Firebase config missing.");
      const clean = usernameInput.trim().toLowerCase().replace(/[^a-z0-9._]/g, "");
      if (!clean) throw new Error("Enter a valid username.");
      const email = `${clean}@swarafocus.local`;
      if (authMode === "signup") {
        const cred = await createUserWithEmailAndPassword(auth, email, passwordInput);
        await updateProfile(cred.user, { displayName: usernameInput.trim() });
        setDisplayName(usernameInput.trim());
      } else {
        await signInWithEmailAndPassword(auth, email, passwordInput);
      }
      setShowAuthModal(false);
      setPasswordInput("");
    } catch (err) {
      setAuthError(err.message.replace("Firebase: ", ""));
    } finally {
      setAuthBusy(false);
    }
  };

  const joinRoom = async (customCode) => {
    if (!user) {
      setShowAuthModal(true);
      return;
    }
    const code = (customCode || roomInput).trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
    if (!code || !db) return;
    setRoomCode(code);
    setRoomInput(code);
    await setDoc(
      doc(db, "sabha_rooms", code),
      { members: { [user.uid]: { name: displayName, goal: currentGoal } }, updatedAt: serverTimestamp() },
      { merge: true }
    );
    onSnapshot(doc(db, "sabha_rooms", code), (snap) => {
      if (snap.exists()) setRoomMembers(snap.data().members || {});
    });
  };

  const formattedTime = `${String(Math.floor(remSec / 60)).padStart(2, "0")}:${String(remSec % 60).padStart(2, "0")}`;
  const ringOffset = 603.19 * (1 - (totalSec > 0 ? remSec / totalSec : 0));
  const goalPct = Math.min(100, Math.round((stats.minutesToday / (stats.dailyTarget || 120)) * 100));

  return (
    <div className={`min-h-[100dvh] w-full flex justify-center ${scene.bg} ${stillMode ? "no-anim" : ""}`}>
      <div className="w-full max-w-md lg:max-w-lg min-h-[100dvh] flex flex-col justify-between px-4 py-3">

        {/* Top Header */}
        <header className="flex items-center justify-between gap-2 pb-2">
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-lg">🪔</span>
              <h1 className="font-editorial text-lg font-bold tracking-tight">SwaraFocus</h1>
            </div>
            <p className="text-[11px] opacity-65">by Narayani Mestha</p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setStillMode((prev) => !prev)}
              className={`px-2.5 py-1.5 rounded-full text-xs font-medium border flex items-center gap-1 active:scale-95 transition cursor-pointer ${
                stillMode ? "bg-slate-800 text-sky-300 border-sky-400/40" : scene.card
              }`}
              title="Still Focus: minimal dark screen with zero animations"
            >
              <EyeOff className="w-3.5 h-3.5" />
              <span>Still</span>
            </button>

            <button
              onClick={() => setShowGuideModal(true)}
              className={`px-2.5 py-1.5 rounded-full text-xs font-medium border flex items-center gap-1 ${scene.card} active:scale-95 transition cursor-pointer`}
              title="How to use SwaraFocus"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Guide</span>
            </button>

            {user ? (
              <button
                onClick={() => signOut(auth)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border ${scene.card} active:scale-95 transition cursor-pointer`}
              >
                {displayName} • Out
              </button>
            ) : (
              <button
                onClick={() => setShowAuthModal(true)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border flex items-center gap-1.5 ${scene.card} active:scale-95 transition cursor-pointer`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Sync</span>
              </button>
            )}
          </div>
        </header>

        {/* 5-Scene Selector Strip (Hidden in Still Mode) */}
        {!stillMode && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 no-scrollbar">
            {Object.values(SCENES).map((s) => {
              const Icon = s.icon;
              const active = s.id === sceneKey;
              return (
                <button
                  key={s.id}
                  onClick={() => handleSceneChange(s.id)}
                  className={`px-2.5 py-1.5 rounded-full text-[11px] font-medium flex items-center gap-1.5 shrink-0 border transition active:scale-95 cursor-pointer ${
                    active ? "text-white shadow-sm border-transparent" : `${scene.card} opacity-75 hover:opacity-100`
                  }`}
                  style={active ? { backgroundColor: s.accent } : {}}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{s.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* MAIN FOCUS VIEW */}
        {tab === "focus" ? (
          <main className="flex-1 flex flex-col justify-evenly gap-2 overflow-y-auto py-1">

            {/* Full-Bleed Courtyard Scene (Hidden in Still Mode) */}
            {!stillMode && (
              <div className="relative w-full h-44 sm:h-48 rounded-2xl overflow-hidden shadow-md border border-black/10">
                <svg
                  viewBox="0 0 400 225"
                  preserveAspectRatio="xMidYMid slice"
                  className="w-full h-full block"
                >
                  <defs>
                    <linearGradient id="dynSky" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={scene.sky[0]} />
                      <stop offset="55%" stopColor={scene.sky[1]} />
                      <stop offset="100%" stopColor={scene.sky[2]} />
                    </linearGradient>
                    <radialGradient id="diyaGlow" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.55" />
                      <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
                    </radialGradient>
                  </defs>

                  <rect width="400" height="162" fill="url(#dynSky)" />
                  <circle cx="200" cy="102" r="46" fill={scene.orb} opacity="0.22" />
                  <circle cx="200" cy="102" r="24" fill={scene.orb} opacity="0.92" />

                  {/* Dawn Birds Gliding in Sky */}
                  {scene.effect === "motes" && sceneKey === "dawn" && (
                    <g
                      stroke="#5C3A21"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      fill="none"
                      className="anim-bird"
                    >
                      <path d="M128 62 Q133 57 138 62 Q143 57 148 62" />
                      <path d="M152 52 Q156 48 160 52 Q164 48 168 52" />
                      <path d="M164 68 Q168 64 172 68 Q176 64 180 68" />
                    </g>
                  )}

                  {/* Basant (Blossom) Clear Flowers & Floating Petals */}
                  {scene.effect === "petals" && (
                    <g>
                      <BlossomFlower cx="126" cy="72" scale={0.65} color="#F9A8D4" className="anim-flower-1" />
                      <BlossomFlower cx="168" cy="56" scale={0.55} color="#FBCFE8" className="anim-flower-2" />
                      <BlossomFlower cx="238" cy="64" scale={0.68} color="#FDBA74" className="anim-flower-3" />
                      <BlossomFlower cx="274" cy="84" scale={0.58} color="#F9A8D4" className="anim-flower-4" />
                      <circle cx="148" cy="90" r="2" fill="#FBCFE8" opacity="0.75" className="anim-mote" />
                      <circle cx="224" cy="94" r="2" fill="#FED7AA" opacity="0.75" className="anim-mote-slow" />
                    </g>
                  )}

                  {/* Monsoon Rain or Night Stars/Motes */}
                  {scene.effect === "rain" && (
                    <g stroke="#BAE6FD" strokeWidth="1.4" strokeLinecap="round">
                      <line x1="120" y1="32" x2="112" y2="56" className="anim-rain" />
                      <line x1="165" y1="45" x2="157" y2="69" className="anim-rain-delay" />
                      <line x1="215" y1="28" x2="207" y2="52" className="anim-rain" />
                      <line x1="260" y1="48" x2="252" y2="72" className="anim-rain-delay" />
                    </g>
                  )}
                  {(scene.effect === "stars" || (scene.effect === "motes" && sceneKey !== "dawn")) && (
                    <g fill="#FDE68A">
                      <circle cx="130" cy="78" r="2.2" className="anim-mote" />
                      <circle cx="178" cy="60" r="1.8" className="anim-mote-slow" />
                      <circle cx="235" cy="72" r="2.3" className="anim-mote" />
                      <circle cx="272" cy="88" r="1.7" className="anim-mote-slow" />
                    </g>
                  )}

                  {/* Layered Hills */}
                  <path d="M0 120 Q95 96 190 116 T400 112 L400 162 L0 162 Z" fill={scene.hills[0]} opacity="0.72" />
                  <path d="M0 132 Q135 114 255 130 T400 124 L400 165 L0 165 Z" fill={scene.hills[1]} />

                  {/* Jharokha Outer Walls & Arch */}
                  <rect x="0" y="0" width="66" height="160" fill={scene.wall} />
                  <rect x="334" y="0" width="66" height="160" fill={scene.wall} />
                  <rect x="66" y="34" width="6" height="126" fill={scene.tableTrim} opacity="0.45" />
                  <rect x="328" y="34" width="6" height="126" fill={scene.tableTrim} opacity="0.45" />
                  <path
                    d="M0 0 L400 0 L400 56 Q356 56 330 40 Q286 22 252 30 Q222 14 200 8 Q178 14 148 30 Q114 22 70 40 Q44 56 0 56 Z"
                    fill={scene.wall}
                  />

                  {/* Garlands Hung on the Blank Left & Right Walls */}
                  <g className="anim-garland">
                    <line x1="33" y1="62" x2="33" y2="132" stroke="#2D6A4F" strokeWidth="2" />
                    {[70, 84, 98, 112, 126].map((gy, i) => (
                      <circle
                        key={`lwg-${i}`}
                        cx="33"
                        cy={gy}
                        r={i % 2 === 0 ? 4.4 : 3.2}
                        fill={i % 2 === 0 ? "#F59E0B" : "#FFFBEB"}
                      />
                    ))}
                  </g>
                  <g className="anim-garland">
                    <line x1="367" y1="62" x2="367" y2="132" stroke="#2D6A4F" strokeWidth="2" />
                    {[70, 84, 98, 112, 126].map((gy, i) => (
                      <circle
                        key={`rwg-${i}`}
                        cx="367"
                        cy={gy}
                        r={i % 2 === 0 ? 4.4 : 3.2}
                        fill={i % 2 === 0 ? "#EA580C" : "#FFFBEB"}
                      />
                    ))}
                  </g>

                  {/* Study Desk */}
                  <rect x="0" y="154" width="400" height="71" fill={scene.table} />
                  <rect x="0" y="154" width="400" height="4" fill={scene.tableTrim} opacity="0.6" />
                  <line x1="25" y1="186" x2="125" y2="186" stroke={scene.tableTrim} strokeWidth="1.2" opacity="0.35" />
                  <line x1="255" y1="195" x2="375" y2="195" stroke={scene.tableTrim} strokeWidth="1.2" opacity="0.35" />

                  {/* Diya */}
                  <circle cx="96" cy="166" r="24" fill="url(#diyaGlow)" />
                  <ellipse cx="96" cy="172" rx="15" ry="4.5" fill="#5C2D16" />
                  <path className="anim-diya" d="M96 151 Q102 161 96 169 Q90 161 96 151 Z" fill="#FBBF24" />

                  {/* Open Notebook */}
                  <path d="M150 182 Q175 177 200 183 Q225 177 250 182 L255 207 Q225 200 200 207 Q175 200 145 207 Z" fill="#FFFDF8" />
                  <line x1="200" y1="183" x2="200" y2="207" stroke="#CBD5E1" strokeWidth="1.2" />
                  <line x1="160" y1="190" x2="190" y2="191" stroke="#E2E8F0" strokeWidth="1" />
                  <line x1="158" y1="197" x2="190" y2="198" stroke="#E2E8F0" strokeWidth="1" />
                  <line x1="210" y1="191" x2="240" y2="190" stroke="#E2E8F0" strokeWidth="1" />
                  <line x1="210" y1="198" x2="242" y2="197" stroke="#E2E8F0" strokeWidth="1" />

                  {/* Kulhad Chai + Soft Rising Steam Puffs Directly Above Rim */}
                  <path d="M277 170 L297 170 L294 185 Q287 188 280 185 Z" fill="#C26A3A" />
                  <ellipse cx="287" cy="170" rx="10" ry="2.8" fill="#6F381B" />
                  <g fill="#FFFFFF" opacity="0.55">
                    <circle cx="287" cy="165" r="2.2" className="anim-steam-1" />
                    <circle cx="288" cy="161" r="2.6" className="anim-steam-2" />
                    <circle cx="286" cy="157" r="3" className="anim-steam-3" />
                  </g>
                </svg>

                <button
                  onClick={toggleAudioPlayPause}
                  title={`${selectedRaga} (${isAudioOn ? "Playing" : "Muted"})`}
                  aria-label="Toggle Raga Audio"
                  className="absolute bottom-2.5 right-2.5 w-8 h-8 rounded-full bg-black/60 backdrop-blur-md text-white flex items-center justify-center shadow-md active:scale-95 transition cursor-pointer"
                >
                  {isAudioOn ? <Volume2 className="w-3.5 h-3.5 text-amber-300" /> : <VolumeX className="w-3.5 h-3.5 opacity-85" />}
                </button>
              </div>
            )}

            {/* Duration Presets + Custom Minutes (Hidden in Still Mode) */}
            {!stillMode && (
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {[
                  { label: "Pomodoro • 25m", mins: 25, m: "Pomodoro" },
                  { label: "Sadhana • 50m", mins: 50, m: "Sadhana" },
                  { label: "Chai • 10m", mins: 10, m: "Chai Break" }
                ].map((p) => (
                  <button
                    key={p.m}
                    onClick={() => applyMinutes(p.mins, p.m)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition active:scale-95 cursor-pointer ${
                      mode === p.m ? "text-white border-transparent shadow-sm" : `${scene.card} opacity-80`
                    }`}
                    style={mode === p.m ? { backgroundColor: scene.accent } : {}}
                  >
                    {p.label}
                  </button>
                ))}

                <div
                  className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] border ${
                    mode === "Custom" ? "text-white border-transparent shadow-sm" : `${scene.card} opacity-85`
                  }`}
                  style={mode === "Custom" ? { backgroundColor: scene.accent } : {}}
                >
                  <button onClick={() => applyMinutes(customMins, "Custom")} className="font-medium cursor-pointer">
                    Custom
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={240}
                    value={customMins}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCustomMins(val);
                      if (Number(val) > 0) applyMinutes(Number(val), "Custom");
                    }}
                    className="w-10 text-center rounded bg-black/15 text-[11px] font-semibold py-0.5 focus:outline-none"
                    aria-label="Custom focus minutes"
                  />
                  <span className="text-[10px] opacity-80">m</span>
                </div>
              </div>
            )}

            {/* Timer Ring */}
            <div className="relative flex items-center justify-center my-1">
              {isRunning && !stillMode && (
                <div
                  className="absolute w-48 h-48 rounded-full blur-xl anim-aura pointer-events-none"
                  style={{ backgroundColor: scene.accent }}
                />
              )}
              <svg className="w-48 h-48 -rotate-90 relative z-10" viewBox="0 0 220 220">
                <circle cx="110" cy="110" r="96" stroke="currentColor" strokeOpacity="0.12" strokeWidth="6" fill="transparent" />
                <circle
                  cx="110"
                  cy="110"
                  r="96"
                  stroke={scene.accent}
                  strokeWidth="6"
                  strokeLinecap="round"
                  fill="transparent"
                  strokeDasharray="603.19"
                  strokeDashoffset={ringOffset}
                />
              </svg>
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center">
                {!stillMode && (
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-60">{mode}</span>
                )}
                <div className="font-editorial text-4xl sm:text-5xl font-bold tabular-nums my-0.5">{formattedTime}</div>
                {!stillMode && (() => {
                    const activeScene = SCENES[sceneKey];
                    const isDarkScene =
                      activeScene?.isDark ||
                      ["night", "dusk", "still"].includes(sceneKey);

                    return (
                      <select
                        value={currentGoal}
                        onChange={(e) => setCurrentGoal(e.target.value)}
                        className={`appearance-none w-fit max-w-[130px] px-2.5 py-[2px] leading-tight rounded-full text-[10px] font-medium backdrop-blur-sm outline-none cursor-pointer transition-colors ${
                          isDarkScene
                            ? "bg-white/10 text-[#f3efe8] hover:bg-white/15"
                            : "bg-[#f6efe4]/85 text-[#3b2314] hover:bg-[#f6efe4]"
                        }`}
                      >
                        {goals.map((goal) => (
                          <option
                            key={goal}
                            value={goal}
                            className={
                              isDarkScene
                                ? "bg-[#191624] text-[#f3efe8]"
                                : "bg-[#f6efe4] text-[#3b2314]"
                            }
                          >
                            {goal}
                          </option>
                        ))}
                      </select>
                    );
                  })()}
        
              </div>
            </div>

            {/* Controls */}
            <div className="flex items-center justify-center gap-3 pb-1">
              <button
                onClick={toggleTimer}
                className="px-6 py-2.5 rounded-full text-white font-semibold text-sm shadow-md flex items-center gap-2 active:scale-95 transition cursor-pointer"
                style={{ backgroundColor: scene.accent }}
              >
                {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{isRunning ? "Pause" : "Start"}</span>
              </button>
              <button
                onClick={() => resetTimer()}
                className={`w-10 h-10 rounded-full border flex items-center justify-center active:scale-95 transition cursor-pointer ${scene.card}`}
                title="Reset"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                onClick={handleCompleteSession}
                className="px-4 py-2.5 rounded-full bg-emerald-600/90 text-white font-semibold text-sm flex items-center gap-1.5 active:scale-95 transition cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Done</span>
              </button>
            </div>
          </main>
        ) : (
          /* STUDIO, SABHA & SADHANA VIEW */
          <section className="flex-1 overflow-y-auto space-y-3 py-1">
            <div className={`p-4 rounded-2xl border ${scene.card}`}>
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h2 className="font-editorial text-sm font-bold">Raga & Soundscape Studio</h2>
                  <p className="text-[11px] opacity-65">
                    {isAudioOn ? `Playing ${selectedRaga}` : `Paused • ${selectedRaga}`}
                  </p>
                </div>
                <button
                  onClick={toggleAudioPlayPause}
                  className="px-3 py-1 rounded-full text-xs font-semibold text-white active:scale-95 cursor-pointer"
                  style={{ backgroundColor: scene.accent }}
                >
                  {isAudioOn ? "Pause" : "Play"}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 mb-3.5">
                {Object.entries(RAGAS).map(([name, info]) => {
                  const active = selectedRaga === name;
                  return (
                    <button
                      key={name}
                      onClick={() => startOrSwitchRaga(name, true)}
                      className={`p-2.5 rounded-xl border text-left transition active:scale-95 cursor-pointer ${
                        active ? "border-2 font-semibold" : "opacity-75"
                      }`}
                      style={active ? { borderColor: scene.accent } : {}}
                    >
                      <div className="text-xs font-bold">{name}</div>
                      <div className="text-[10px] opacity-70">{info.mood}</div>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-3">
                  <span className="shrink-0">1. Raga & Tanpura</span>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={volRaga}
                    onChange={(e) => setVolRaga(Number(e.target.value))}
                    className="w-32 cursor-pointer"
                  />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="shrink-0">2. Monsoon Rain</span>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={volRain}
                    onChange={(e) => setVolRain(Number(e.target.value))}
                    className="w-32 cursor-pointer"
                  />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="shrink-0">3. Temple Breeze</span>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={volBreeze}
                    onChange={(e) => setVolBreeze(Number(e.target.value))}
                    className="w-32 cursor-pointer"
                  />
                </div>
              </div>
            </div>

            {/* Sabha Study Room */}
            <div className="p-4 rounded-2xl border border-current/15 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-editorial text-sm font-bold flex items-center gap-1.5">
                  <Users className="w-4 h-4" /> Sabha Study Room
                </h2>
                <span className="text-[11px] opacity-70">
                  {roomCode ? `Room: ${roomCode}` : "Up to 6-digit code"}
                </span>
              </div>

              <p className="text-[11px] opacity-65">
                Study together in a shared room using a code or invite link.
              </p>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={roomInput}
                  maxLength={6}
                  onChange={(e) =>
                    setRoomInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))
                  }
                  placeholder="6-digit code (e.g. KASHI7)"
                  className="flex-1 px-3 py-2 rounded-xl text-xs border border-current/20 bg-transparent outline-none"
                />
                <button
                  type="button"
                  onClick={() => joinRoom()}
                  style={{ backgroundColor: scene.accent }}
                  className="px-3 py-2 rounded-xl text-xs font-semibold text-white hover:opacity-90 active:scale-95 transition cursor-pointer"
                >
                  Join / Create
                </button>
              </div>

              {roomCode && (
                <div className="mt-2.5 space-y-2 text-xs">
                  <div className="space-y-1">
                    {Object.values(roomMembers).map((m, idx) => (
                      <div
                        key={idx}
                        className="flex justify-between px-2.5 py-1.5 rounded-lg bg-black/5 dark:bg-white/5"
                      >
                        <span>🪷 {m.name}</span>
                        <span className="opacity-75">{m.goal}</span>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={async () => {
                      const shareUrl = `${window.location.origin}${window.location.pathname}?room=${roomCode}`;
                      try {
                        await navigator.clipboard.writeText(shareUrl);
                        setCopiedLink(true);
                        setTimeout(() => setCopiedLink(false), 1800);
                      } catch {
                        window.prompt("Copy your Sabha room link:", shareUrl);
                      }
                    }}
                    className="w-full py-1.5 px-3 rounded-xl text-[11px] font-semibold border border-current/20 hover:opacity-90 active:scale-95 transition cursor-pointer"
                  >
                    {copiedLink ? "✓ Link Copied" : "Copy Invite Link"}
                  </button>
                </div>
              )}
            </div>
            {/* Today's Sadhana */}
            <div className={`p-4 rounded-2xl border ${scene.card} space-y-3`}>
              <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                <span className="font-editorial text-sm">Today's Sadhana</span>

                {editingTarget ? (
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min={5}
                      max={720}
                      value={targetInput}
                      onChange={(e) => setTargetInput(e.target.value)}
                      className="w-16 px-2 py-0.5 rounded bg-black/10 border border-current/20 text-xs text-right focus:outline-none"
                    />
                    <span className="text-[11px]">m</span>
                    <button
                      onClick={handleSaveTarget}
                      className="px-2 py-0.5 rounded text-[11px] font-semibold text-white cursor-pointer"
                      style={{ backgroundColor: scene.accent }}
                    >
                      Save
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      setTargetInput(stats.dailyTarget || 120);
                      setEditingTarget(true);
                    }}
                    className="flex items-center gap-1 opacity-85 hover:opacity-100 cursor-pointer"
                    title="Edit daily study goal (minutes)"
                  >
                    <span>{stats.minutesToday} / {stats.dailyTarget}m ({goalPct}%)</span>
                    <Pencil className="w-3 h-3 opacity-70" />
                  </button>
                )}
              </div>

              <div className="w-full h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                <div className="h-full rounded-full transition-all" style={{ width: `${goalPct}%`, backgroundColor: scene.accent }} />
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2 rounded-xl bg-black/5 dark:bg-white/5">
                  <div className="text-base font-bold" style={{ color: scene.accent }}>{stats.streak}d</div>
                  <div className="text-[10px] opacity-70">Streak</div>
                </div>
                <div className="p-2 rounded-xl bg-black/5 dark:bg-white/5">
                  <div className="text-base font-bold">{stats.minutesToday}m</div>
                  <div className="text-[10px] opacity-70">Today</div>
                </div>
                <div className="p-2 rounded-xl bg-black/5 dark:bg-white/5">
                  <div className="text-base font-bold">{stats.sessionsToday}</div>
                  <div className="text-[10px] opacity-70">Sessions</div>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between text-[11px] opacity-65">
                  <span>Your Study Goals (local to {displayName})</span>
                </div>
                <div className="flex gap-1.5">
                  <input
                    value={newGoalText}
                    onChange={(e) => setNewGoalText(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleAddGoal()}
                    placeholder="Add custom study goal..."
                    className="flex-1 px-3 py-1.5 rounded-xl text-xs bg-black/5 dark:bg-white/5 border border-current/15 focus:outline-none"
                  />
                  <button
                    onClick={handleAddGoal}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold text-white cursor-pointer"
                    style={{ backgroundColor: scene.accent }}
                  >
                    Add
                  </button>
                </div>

                {goals.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {goals.map((g) => (
                      <div
                        key={g}
                        className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] border ${
                          currentGoal === g ? "font-semibold" : "opacity-80"
                        }`}
                        style={currentGoal === g ? { borderColor: scene.accent } : {}}
                      >
                        <button onClick={() => setCurrentGoal(g)} className="cursor-pointer">
                          {g}
                        </button>
                        <button
                          onClick={() => handleDeleteGoal(g)}
                          className="opacity-60 hover:opacity-100 hover:text-red-500 cursor-pointer"
                          title={`Delete ${g}`}
                          aria-label={`Delete ${g}`}
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Bottom Navigation */}
        <nav className="grid grid-cols-2 border-t border-current/10 pt-2 mt-1">
          <button
            onClick={() => setTab("focus")}
            className={`py-1.5 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
              tab === "focus" ? "opacity-100" : "opacity-55"
            }`}
            style={tab === "focus" ? { color: scene.accent } : {}}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Courtyard Focus</span>
          </button>
          <button
            onClick={() => setTab("studio")}
            className={`py-1.5 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
              tab === "studio" ? "opacity-100" : "opacity-55"
            }`}
            style={tab === "studio" ? { color: scene.accent } : {}}
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>Studio & Sadhana</span>
          </button>
        </nav>
      </div>

      {/* How-To Guide Pop-Up Modal */}
      {showGuideModal && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-[#FAF6F0] text-[#4A2E1B] p-6 shadow-2xl relative border border-amber-900/15">
            <button
              onClick={() => setShowGuideModal(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-black/5 opacity-70 hover:opacity-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 mb-1">
              <span className="text-xl">🪔</span>
              <h3 className="font-editorial text-xl font-bold">How to Use SwaraFocus</h3>
            </div>
            <p className="text-xs opacity-70 mb-4">Instant guest access—start focusing right away.</p>

            <div className="space-y-2.5 text-xs">
              <div className="p-3 rounded-2xl bg-white/90 border border-amber-900/10">
                <div className="font-bold text-[#D96B38] mb-0.5">1. Scenes & Still Focus Mode</div>
                <p className="opacity-80">Pick from 5 Indian scenes (Dawn birds, Basant blossoms, Monsoon rain, Dusk, Midnight), or tap <strong>Still</strong> for a minimal dark screen with zero animations or extra controls.</p>
              </div>
              <div className="p-3 rounded-2xl bg-white/90 border border-amber-900/10">
                <div className="font-bold text-[#D96B38] mb-0.5">2. Raga & 3 Sound Sliders</div>
                <p className="opacity-80">Tap the speaker icon on the scene or open <strong>Studio & Sadhana</strong> to pick a raga and adjust Raga/Tanpura, Monsoon Rain, and Temple Breeze.</p>
              </div>
              <div className="p-3 rounded-2xl bg-white/90 border border-amber-900/10">
                <div className="font-bold text-[#D96B38] mb-0.5">3. Timer, Goals & Daily Target</div>
                <p className="opacity-80">Use presets or <strong>Custom</strong> minutes, add/delete local study goals, and tap the pencil icon to edit your daily minute target.</p>
              </div>
              <div className="p-3 rounded-2xl bg-white/90 border border-amber-900/10">
                <div className="font-bold text-[#D96B38] mb-0.5">4. Sabha Rooms & Sync</div>
                <p className="opacity-80">Sign in via <strong>Sync</strong> and enter up to a <strong>6-digit room code</strong> in Sabha Study Room to study together.</p>
              </div>
            </div>

            <button
              onClick={() => setShowGuideModal(false)}
              className="w-full mt-4 py-2.5 rounded-full bg-[#D96B38] text-white text-xs font-semibold shadow-md active:scale-95 transition cursor-pointer"
            >
              Got it, Let's Focus
            </button>
          </div>
        </div>
      )}

      {/* Optional Sync / Account Modal */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-[#FAF6F0] text-[#4A2E1B] p-6 shadow-2xl relative">
            <button onClick={() => setShowAuthModal(false)} className="absolute top-4 right-4 p-1 opacity-60 hover:opacity-100 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
            <h3 className="font-editorial text-xl font-bold mb-1">Sync Across Devices</h3>
            <p className="text-xs opacity-70 mb-4">Save streaks & join live Sabha Study Rooms.</p>
            <form onSubmit={handleAuthSubmit} className="space-y-3">
              <input
                type="text"
                required
                placeholder="Username"
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-amber-900/15 text-sm focus:outline-none"
              />
              <input
                type="password"
                required
                minLength={6}
                placeholder="Password (6+ chars)"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-amber-900/15 text-sm focus:outline-none"
              />
              {authError && <p className="text-xs text-red-600">{authError}</p>}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="submit"
                  disabled={authBusy}
                  onClick={() => setAuthMode("login")}
                  className="py-2.5 rounded-xl bg-[#D96B38] text-white text-xs font-semibold cursor-pointer"
                >
                  Log In
                </button>
                <button
                  type="submit"
                  disabled={authBusy}
                  onClick={() => setAuthMode("signup")}
                  className="py-2.5 rounded-xl bg-[#F2E9DC] text-xs font-semibold cursor-pointer"
                >
                  Create Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}