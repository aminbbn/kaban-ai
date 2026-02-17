import React, { useEffect, useRef, useState } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality, Blob as GenAIBlob } from '@google/genai';
import { Mic, MicOff, Power, Volume2, UserCircle2 } from 'lucide-react';
import { BoardData } from '../types';

interface SecretaryWidgetProps {
  boardData: BoardData;
}

// Audio helpers based on Gemini SDK docs
function createBlob(data: Float32Array): GenAIBlob {
  const l = data.length;
  const int16 = new Int16Array(l);
  for (let i = 0; i < l; i++) {
    int16[i] = data[i] * 32768;
  }
  const uint8 = new Uint8Array(int16.buffer);
  
  // Custom binary string encoding to avoid stack overflow with large arrays
  let binary = '';
  const len = uint8.byteLength;
  const chunk = 0x8000; // 32k chunks
  for (let i = 0; i < len; i += chunk) {
    binary += String.fromCharCode.apply(
      null,
      // @ts-ignore - Array.from/slice approach for Uint8Array
      uint8.subarray(i, Math.min(i + chunk, len)) 
    );
  }
  
  return {
    data: btoa(binary),
    mimeType: 'audio/pcm;rate=16000',
  };
}

function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

export const SecretaryWidget: React.FC<SecretaryWidgetProps> = ({ boardData }) => {
  const [isConnected, setIsConnected] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Refs for audio handling
  const sessionPromiseRef = useRef<Promise<any> | null>(null);
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      disconnect();
    };
  }, []);

  const connect = async () => {
    if (!process.env.API_KEY) {
      setError("API Key missing");
      return;
    }
    setError(null);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      // Initialize Audio Contexts
      inputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      
      const inputCtx = inputAudioContextRef.current;
      const outputCtx = outputAudioContextRef.current;

      // Get Microphone Stream
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Prepare Board Context for the AI
      const boardSummary = JSON.stringify({
        columns: boardData.columns.map(c => c.title),
        tasks: boardData.tasks.map(t => ({
          title: t.title,
          status: boardData.columns.find(c => c.id === t.columnId)?.title,
          priority: t.priority,
          assignee: t.assignee
        })),
        stats: {
          total: boardData.tasks.length,
          highPriority: boardData.tasks.filter(t => t.priority === 'High' || t.priority === 'Critical').length
        }
      });

      const systemInstruction = `
        شما «سارا» هستید، منشی اجرایی و وفادار پروژه KanbanAI.
        
        قوانین بسیار مهم:
        1. شما باید کاربر را همیشه و در هر جمله‌ای «جناب رئیس» (Mr. President) خطاب کنید. این بسیار مهم است.
        2. زبان شما فارسی است.
        3. لحن شما رسمی، محترمانه، اما گرم و دلسوزانه است.
        4. شما به داده‌های پروژه دسترسی دارید. اگر جناب رئیس پرسید پروژه چطور پیش می‌رود، بر اساس داده‌های زیر گزارش دهید.
        5. پاسخ‌های شما باید کوتاه و صوتی باشد.

        داده‌های فعلی بورد پروژه:
        ${boardSummary}
      `;

      // Connect to Gemini Live
      sessionPromiseRef.current = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        callbacks: {
          onopen: () => {
            console.log("Secretary connected");
            setIsConnected(true);
            
            // Setup Input Stream Processing
            const source = inputCtx.createMediaStreamSource(stream);
            const scriptProcessor = inputCtx.createScriptProcessor(4096, 1, 1);
            
            scriptProcessor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const pcmBlob = createBlob(inputData);
              sessionPromiseRef.current?.then(session => {
                session.sendRealtimeInput({ media: pcmBlob });
              });
            };
            
            source.connect(scriptProcessor);
            scriptProcessor.connect(inputCtx.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
            // Handle Audio Output
            const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (base64Audio) {
              setIsSpeaking(true);
              
              if (outputCtx.state === 'suspended') {
                await outputCtx.resume();
              }

              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputCtx.currentTime);
              
              const audioBuffer = await decodeAudioData(
                decode(base64Audio),
                outputCtx,
                24000,
                1
              );
              
              const source = outputCtx.createBufferSource();
              source.buffer = audioBuffer;
              source.connect(outputCtx.destination);
              
              source.addEventListener('ended', () => {
                sourcesRef.current.delete(source);
                if (sourcesRef.current.size === 0) {
                  setIsSpeaking(false);
                }
              });
              
              source.start(nextStartTimeRef.current);
              nextStartTimeRef.current += audioBuffer.duration;
              sourcesRef.current.add(source);
            }

            // Handle Interruptions
            if (message.serverContent?.interrupted) {
              console.log("Interrupted");
              sourcesRef.current.forEach(s => s.stop());
              sourcesRef.current.clear();
              nextStartTimeRef.current = 0;
              setIsSpeaking(false);
            }
          },
          onclose: () => {
            console.log("Secretary disconnected");
            setIsConnected(false);
            setIsSpeaking(false);
          },
          onerror: (err) => {
            console.error("Secretary error", err);
            setError("اتصال قطع شد");
            setIsConnected(false);
          }
        },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } 
          },
          systemInstruction: systemInstruction,
        }
      });

    } catch (e) {
      console.error(e);
      setError("خطا در برقراری ارتباط");
    }
  };

  const disconnect = () => {
    // Stop Microphone
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    
    // Close Audio Contexts
    inputAudioContextRef.current?.close();
    outputAudioContextRef.current?.close();
    
    // Stop Playback
    sourcesRef.current.forEach(s => s.stop());
    sourcesRef.current.clear();
    
    // Close Session (we can't explicitly close the promise object easily, 
    // but stopping media and context effectively kills the loop)
    // Ideally we would call session.close() if we had the session object stored outside the promise.
    // For now, reloading the widget or re-connecting resets state.
    
    setIsConnected(false);
    setIsSpeaking(false);
    nextStartTimeRef.current = 0;
  };

  const toggleConnection = () => {
    if (isConnected) {
      disconnect();
    } else {
      connect();
    }
  };

  return (
    <div className={`fixed bottom-6 right-6 z-50 flex flex-col items-end gap-2 font-sans ${isExpanded ? 'translate-y-0' : 'translate-y-0'}`}>
      
      {/* Chat Bubble / Status Panel */}
      {isExpanded && (
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 w-72 mb-2 animate-slide-in origin-bottom-right">
          <div className="flex items-center gap-3 mb-3 pb-3 border-b border-slate-100 dark:border-slate-700">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${isConnected ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'}`}>
               <UserCircle2 className="text-white" size={24} />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 dark:text-white text-sm">منشی (سارا)</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isConnected ? (isSpeaking ? 'در حال صحبت...' : 'گوش می‌دهم...') : 'آفلاین'}
              </p>
            </div>
          </div>
          
          <div className="bg-slate-50 dark:bg-slate-900 rounded-lg p-3 min-h-[80px] flex items-center justify-center text-center">
             {error ? (
               <span className="text-red-500 text-sm">{error}</span>
             ) : isConnected ? (
               <div className="flex items-center gap-1 h-8">
                 {[1,2,3,4,5].map(i => (
                   <div 
                    key={i} 
                    className={`w-1 bg-emerald-500 rounded-full transition-all duration-100 ${isSpeaking ? 'animate-pulse' : 'h-1'}`}
                    style={{ height: isSpeaking ? `${Math.random() * 24 + 4}px` : '4px' }}
                   ></div>
                 ))}
               </div>
             ) : (
               <p className="text-xs text-slate-400">برای شروع مکالمه با منشی دکمه اتصال را بزنید.</p>
             )}
          </div>

          <div className="mt-3 text-center">
            <p className="text-[10px] text-slate-400">
              «سلام جناب رئیس، من سارا هستم. چه کمکی از دستم برمیاد؟»
            </p>
          </div>
        </div>
      )}

      {/* Main Floating Button */}
      <button 
        onClick={() => {
           if (!isExpanded) setIsExpanded(true);
           else if (!isConnected) connect(); 
           else toggleConnection(); // Allow toggle if expanded
        }}
        className={`
          flex items-center justify-center w-14 h-14 rounded-full shadow-lg transition-all duration-300
          ${isConnected 
            ? 'bg-red-500 hover:bg-red-600 text-white animate-pulse ring-4 ring-red-200 dark:ring-red-900' 
            : 'bg-indigo-600 hover:bg-indigo-700 text-white'
          }
        `}
      >
        {isConnected ? <Power size={24} /> : <Mic size={24} />}
      </button>
      
      {/* Toggle Expand (Small button) */}
      {isExpanded && (
        <button 
          onClick={() => {
            disconnect();
            setIsExpanded(false);
          }}
          className="absolute -top-2 -left-2 bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-300 rounded-full p-1 hover:bg-slate-300 dark:hover:bg-slate-600"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        </button>
      )}

    </div>
  );
};