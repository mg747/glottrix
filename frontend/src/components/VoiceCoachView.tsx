import React, { useEffect, useRef, useState } from "react";
import {
  Mic,
  Square,
  Send,
  Volume2,
  Eye,
  EyeOff,
  BookmarkPlus,
  Trash2,
  Sparkles,
  Gauge,
  Radio,
} from "lucide-react";
import { api } from "../api";
import type { AppMeta, ChatMessage, UserProfile } from "../types";
import { resolveSpeakTarget, useLanguageVoicePreset } from "../utils/voiceSelection";

interface Props {
  user: UserProfile;
  meta: AppMeta;
  onUserUpdate: (u: UserProfile) => void;
}

export const VoiceCoachView: React.FC<Props> = ({ user, meta, onUserUpdate }) => {
  const [targetLang, setTargetLang] = useState(user.target_lang || "Spanish");
  const [scenarioId, setScenarioId] = useState(meta.scenarios[0]?.id || "cafe");
  const {
    presets: voicePresets,
    selectedKey: voiceKey,
    setSelectedKey: setVoiceKey,
    activePreset: activeVoicePreset,
  } = useLanguageVoicePreset(meta.partners, targetLang);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [suggestedReplies, setSuggestedReplies] = useState<string[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [showTranslations, setShowTranslations] = useState(true);
  const [playbackRate, setPlaybackRate] = useState<0.75 | 1.0 | 1.15>(1.0);
  const [error, setError] = useState("");
  const [savedToast, setSavedToast] = useState("");
  const [speakingTag, setSpeakingTag] = useState<string | null>(null);
  const [voiceTip, setVoiceTip] = useState<{ score: number; feedback: string; tip: string } | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const activeScenario = meta.scenarios.find((s) => s.id === scenarioId) || meta.scenarios[0];

  useEffect(() => {
    return () => {
      api.stopSpeaking();
      if (mediaRecorderRef.current) {
        mediaRecorderRef.current.onstop = null;
        if (mediaRecorderRef.current.state !== "inactive") {
          mediaRecorderRef.current.stop();
        }
      }
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setError("");
    setVoiceTip(null);
    api.stopSpeaking();
    setSpeakingTag(null);
    api
      .getCoachMessages(targetLang, scenarioId)
      .then((res) => {
        if (cancelled) return;
        setMessages(res.messages);
        if (res.messages.length === 0 && activeScenario) {
          setSuggestedReplies([]);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load conversation");
      });
    return () => {
      cancelled = true;
    };
  }, [targetLang, scenarioId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const speakWithCoachVoice = async (
    text: string,
    fallbackVoice = activeScenario?.voice || "Aoede",
    tag = "latest"
  ) => {
    const target = resolveSpeakTarget(activeVoicePreset, fallbackVoice);
    await api.speak(text, targetLang, target.voice, playbackRate, {
      ...target.options,
      onStart: () => setSpeakingTag(tag),
      onEnd: () => setSpeakingTag((prev) => (prev === tag ? null : prev)),
    });
  };

  const startScene = async () => {
    if (loading) return;
    setError("");
    setLoading(true);
    try {
      const res = await api.startCoachScene({ target_lang: targetLang, scenario_id: scenarioId });
      const turn = res.turn;
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: turn.reply,
          translation: turn.english_translation,
          phonetic: turn.phonetic_guide,
          correction: turn.correction,
          cultural_note: turn.cultural_tip,
        },
      ]);
      setSuggestedReplies(turn.suggested_replies || []);
      onUserUpdate(res.user);
      await speakWithCoachVoice(turn.reply, res.voice || "Aoede", "latest");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open roleplay scene");
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async (text: string) => {
    const clean = text.trim();
    if (!clean || loading) return;
    setError("");
    setInput("");
    setLoading(true);
    const optimisticIdx = messages.length;
    setMessages((prev) => [...prev, { role: "user", content: clean }]);
    try {
      const res = await api.sendCoachMessage({
        message: clean,
        target_lang: targetLang,
        scenario_id: scenarioId,
      });
      const turn = res.turn;
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: turn.reply,
          translation: turn.english_translation,
          phonetic: turn.phonetic_guide,
          correction: turn.correction,
          cultural_note: turn.cultural_tip,
        },
      ]);
      setSuggestedReplies(turn.suggested_replies || []);
      onUserUpdate(res.user);
      await speakWithCoachVoice(turn.reply, res.voice || "Aoede", "latest");
    } catch (err) {
      setMessages((prev) => prev.filter((_, idx) => idx !== optimisticIdx));
      setInput(clean);
      setError(err instanceof Error ? err.message : "Coach request failed");
    } finally {
      setLoading(false);
    }
  };

  const toggleRecording = async () => {
    if (recording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setRecording(false);
      return;
    }

    setError("");
    api.stopSpeaking();
    setSpeakingTag(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        if (streamRef.current === stream) streamRef.current = null;
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        if (blob.size < 400) return;
        setLoading(true);
        try {
          const res = await api.sendCoachVoice(blob, targetLang, scenarioId);
          const a = res.analysis;
          setVoiceTip({
            score: a.pronunciation_score,
            feedback: a.fluency_feedback,
            tip: a.tip,
          });
          setMessages((prev) => [
            ...prev,
            { role: "user", content: a.transcript, pronunciation_score: a.pronunciation_score },
            {
              role: "assistant",
              content: a.coach_reply,
              translation: a.coach_translation,
              correction: a.fluency_feedback,
              cultural_note: a.tip,
            },
          ]);
          setSuggestedReplies(a.suggested_replies || []);
          onUserUpdate(res.user);
          await speakWithCoachVoice(a.coach_reply, res.voice || "Aoede", "latest");
        } catch (err) {
          setError(err instanceof Error ? err.message : "Voice analysis failed");
        } finally {
          setLoading(false);
        }
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setError("Microphone access denied or unavailable. You can still type below!");
    }
  };

  const handleSavePhrase = async (msg: ChatMessage) => {
    try {
      const res = await api.addCard({
        word: msg.content.slice(0, 180),
        language: targetLang,
        phonetic: msg.phonetic || "",
        part_of_speech: "phrase",
        definition: msg.translation || "Conversational expression from Roleplay",
        examples: [msg.content],
      });
      onUserUpdate(res.user);
      setSavedToast("Saved to Flashcard Dojo (+10 XP)");
      setTimeout(() => setSavedToast(""), 2400);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save phrase");
    }
  };

  const handleClear = async () => {
    api.stopSpeaking();
    setSpeakingTag(null);
    await api.clearCoachMessages(targetLang, scenarioId);
    setMessages([]);
    setSuggestedReplies([]);
    setVoiceTip(null);
  };

  return (
    <div className="space-y-4 pb-8">
      {/* Control Header */}
      <div className="glass-panel rounded-3xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-zinc-900 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-teal-700" />
              1-on-1 Voice &amp; Roleplay Coach
            </h1>
            <p className="text-xs text-zinc-500 mt-0.5">{activeScenario?.setting}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowTranslations((v) => !v)}
              className="px-3 py-1.5 rounded-xl bg-[#FAF8F4] border border-stone-300 text-xs text-zinc-700 hover:border-teal-600 flex items-center gap-1.5 font-medium"
            >
              {showTranslations ? <Eye className="w-3.5 h-3.5 text-teal-700" /> : <EyeOff className="w-3.5 h-3.5" />}
              {showTranslations ? "Translations On" : "Immersion Only"}
            </button>

            <button
              type="button"
              onClick={() =>
                setPlaybackRate((r) => (r === 1.0 ? 0.75 : r === 0.75 ? 1.15 : 1.0))
              }
              className="px-3 py-1.5 rounded-xl bg-[#FAF8F4] border border-stone-300 text-xs font-mono font-semibold text-teal-800 hover:border-teal-600"
            >
              Audio {playbackRate}x
            </button>

            <button
              type="button"
              onClick={handleClear}
              className="px-3 py-1.5 rounded-xl bg-[#FAF8F4] hover:bg-rose-50 border border-stone-300 hover:border-rose-300 text-xs text-zinc-600 hover:text-rose-700 flex items-center gap-1 font-medium"
            >
              <Trash2 className="w-3.5 h-3.5" /> Reset
            </button>
            {speakingTag && (
              <button
                type="button"
                onClick={() => {
                  api.stopSpeaking();
                  setSpeakingTag(null);
                }}
                className="px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-300 text-xs text-rose-700 font-semibold flex items-center gap-1"
              >
                <Radio className="w-3.5 h-3.5 animate-pulse" /> Stop Audio
              </button>
            )}
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
              Language to Practice
            </label>
            <select
              value={targetLang}
              onChange={(e) => setTargetLang(e.target.value)}
              className="w-full rounded-xl bg-white border border-stone-300 px-3 py-2 text-sm text-teal-800 font-medium focus:outline-none focus:border-teal-600"
            >
              {meta.language_names.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
              Roleplay Scenario
            </label>
            <select
              value={scenarioId}
              onChange={(e) => setScenarioId(e.target.value)}
              className="w-full rounded-xl bg-white border border-stone-300 px-3 py-2 text-sm text-zinc-900 focus:outline-none focus:border-teal-600"
            >
              {meta.scenarios.map((s) => (
                <option key={s.id} value={s.id}>
                  [{s.difficulty}] {s.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
              Voice &amp; Regional Dialect
            </label>
            <select
              value={voiceKey}
              onChange={(e) => setVoiceKey(e.target.value)}
              className="w-full rounded-xl bg-white border border-stone-300 px-3 py-2 text-sm text-zinc-800 focus:outline-none focus:border-teal-600"
            >
              {voicePresets.map((vp) => (
                <option key={vp.key} value={vp.key}>
                  {vp.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {voiceTip && (
        <div className="glass-panel rounded-2xl p-4 border-emerald-300 bg-emerald-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 border border-emerald-300 flex flex-col items-center justify-center shrink-0">
              <Gauge className="w-4 h-4 text-emerald-700" />
              <span className="text-xs font-mono font-bold text-emerald-900">{voiceTip.score}%</span>
            </div>
            <div>
              <div className="text-xs font-semibold text-emerald-800 uppercase tracking-wider">
                Pronunciation Feedback
              </div>
              <div className="text-sm text-zinc-900 font-medium">{voiceTip.feedback}</div>
              <div className="text-xs text-zinc-600 mt-0.5">Tip: {voiceTip.tip}</div>
            </div>
          </div>
        </div>
      )}

      {savedToast && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2 text-xs text-emerald-900 font-medium">
          {savedToast}
        </div>
      )}

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Conversation Stream */}
      <div className="glass-panel rounded-3xl p-4 sm:p-5 min-h-[340px] max-h-[52vh] overflow-y-auto space-y-4">
        {messages.length === 0 && (
          <div className="text-center py-12 space-y-3">
            <div className="text-sm text-zinc-600">
              Start your <span className="text-teal-700 font-semibold">{activeScenario?.title}</span> practice in{" "}
              <span className="text-teal-700 font-semibold">{targetLang}</span>.
            </div>
            <button
              type="button"
              onClick={startScene}
              disabled={loading}
              className="btn-primary px-5 py-2.5 rounded-xl text-xs"
            >
              Start Conversation
            </button>
          </div>
        )}

        {messages.map((m, idx) => (
          <div key={idx} className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}>
            <div
              className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3 space-y-1.5 ${
                m.role === "user"
                  ? "bg-teal-700 text-white shadow-sm"
                  : "bg-[#F4F1EA] border border-[#E5E0D5] text-zinc-900"
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <span
                  className={`text-[10px] font-semibold uppercase tracking-wider ${
                    m.role === "user" ? "text-teal-100" : "text-teal-800"
                  }`}
                >
                  {m.role === "user" ? "You" : "Native Cadence Coach"}
                </span>
                <div className="flex items-center gap-1.5">
                  {typeof m.pronunciation_score === "number" && (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/20 text-white font-semibold">
                      Clarity {m.pronunciation_score}%
                    </span>
                  )}
                  {m.role === "assistant" && (
                    <>
                      <button
                        type="button"
                        onClick={() => speakWithCoachVoice(m.content, activeScenario?.voice || "Aoede", `msg-${idx}`)}
                        className={`p-1 rounded-lg transition ${
                          speakingTag === `msg-${idx}` || (speakingTag === "latest" && idx === messages.length - 1)
                            ? "text-white bg-teal-700 animate-pulse"
                            : "text-teal-700 hover:bg-teal-100"
                        }`}
                        title="Play voice"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSavePhrase(m)}
                        className="text-emerald-700 hover:text-emerald-900 p-1 rounded-lg hover:bg-emerald-100"
                        title="Save to Flashcard Dojo"
                      >
                        <BookmarkPlus className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="text-sm sm:text-base font-medium leading-relaxed">{m.content}</div>

              {m.phonetic && <div className="text-xs font-mono text-teal-700">{m.phonetic}</div>}

              {showTranslations && m.translation && (
                <div className="text-xs text-zinc-600 pt-1.5 border-t border-[#E2DDD2]">{m.translation}</div>
              )}

              {m.correction && (
                <div className="text-xs text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 mt-1">
                  <span className="font-semibold">Coach Note:</span> {m.correction}
                </div>
              )}

              {m.cultural_note && (
                <div className="text-xs text-indigo-900 bg-indigo-50 border border-indigo-200 rounded-xl px-3 py-2">
                  <span className="font-semibold">Culture:</span> {m.cultural_note}
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-2 text-xs text-teal-700 font-medium px-2">
            <span className="w-2 h-2 rounded-full bg-teal-600 animate-ping" />
            Preparing coaching response...
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Tap-to-reply suggestion chips */}
      {suggestedReplies.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {suggestedReplies.map((s, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => sendMessage(s)}
              className="text-xs px-3 py-1.5 rounded-full bg-white hover:bg-teal-50 border border-stone-300 hover:border-teal-500 text-teal-900 font-medium transition shadow-sm"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Voice + Text Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="glass-panel rounded-2xl p-2.5 flex items-center gap-2"
      >
        <button
          type="button"
          onClick={toggleRecording}
          disabled={loading}
          className={`p-3 rounded-xl border transition shrink-0 ${
            recording
              ? "bg-rose-50 border-rose-400 text-rose-700 animate-pulse"
              : "bg-teal-50 border-teal-200 text-teal-700 hover:bg-teal-100"
          }`}
          title={recording ? "Stop & analyze pronunciation" : "Hold/tap to speak"}
        >
          {recording ? <Square className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button>

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={recording ? "Listening... tap stop when done" : `Speak or type in ${targetLang}...`}
          className="flex-1 bg-transparent px-3 py-2 text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none"
        />

        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="btn-primary px-4 py-2.5 rounded-xl text-sm flex items-center gap-1.5 shrink-0"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>
    </div>
  );
};
