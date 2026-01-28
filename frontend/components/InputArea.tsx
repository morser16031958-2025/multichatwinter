
import React, { useState, useRef } from 'react';
import { Attachment } from '../types';
import { Send, Paperclip, Mic, X, Video, Music, Loader2 } from 'lucide-react';
import { translations, Language } from '../translations';

interface InputAreaProps {
  onSend: (text: string, attachments: Attachment[]) => void;
  isLoading: boolean;
  language: Language;
}

const InputArea: React.FC<InputAreaProps> = ({ onSend, isLoading, language }) => {
  const [text, setText] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const t = translations[language];
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const timerRef = useRef<number | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    for (const file of Array.from(files) as File[]) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64Data = (event.target?.result as string).split(',')[1];
        const newAttachment: Attachment = {
          id: crypto.randomUUID(),
          type: file.type.startsWith('image/') ? 'image' : file.type.startsWith('video/') ? 'video' : 'audio',
          mimeType: file.type,
          data: base64Data,
          url: URL.createObjectURL(file),
        };
        setAttachments(prev => [...prev, newAttachment]);
      };
      reader.readAsDataURL(file);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeAttachment = (id: string) => {
    setAttachments(prev => prev.filter(a => a.id !== id));
  };

  const handleSubmit = () => {
    if (!text.trim() && attachments.length === 0) return;
    onSend(text, attachments);
    setText('');
    setAttachments([]);
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];

      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.onstop = async () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onload = (event) => {
          const base64Data = (event.target?.result as string).split(',')[1];
          const newAttachment: Attachment = {
            id: crypto.randomUUID(),
            type: 'audio',
            mimeType: 'audio/webm',
            data: base64Data,
            url: URL.createObjectURL(blob),
          };
          setAttachments(prev => [...prev, newAttachment]);
        };
        reader.readAsDataURL(blob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setRecordingTime(0);
      timerRef.current = window.setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } catch (err) {
      console.error("Failed to start recording:", err);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) clearInterval(timerRef.current);
    }
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="p-6 pt-2 border-t border-slate-800 bg-slate-900/50 backdrop-blur-md">
      {attachments.length > 0 && (
        <div className="flex flex-wrap gap-3 mb-4 max-h-32 overflow-y-auto p-2">
          {attachments.map(att => (
            <div key={att.id} className="relative group">
              <div className="w-20 h-20 rounded-xl border border-slate-700 overflow-hidden bg-slate-800 shadow-lg">
                {att.type === 'image' ? (
                  <img src={att.url} alt="preview" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 gap-1 p-1 text-[10px] text-center">
                    {att.type === 'video' ? <Video className="w-6 h-6" /> : <Music className="w-6 h-6" />}
                    <span className="truncate w-full">{att.type.toUpperCase()}</span>
                  </div>
                )}
              </div>
              <button onClick={() => removeAttachment(att.id)} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-0.5 shadow-md">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-end gap-3 max-w-5xl mx-auto">
        <div className="flex-1 bg-slate-800 border border-slate-700 rounded-2xl overflow-hidden shadow-inner flex flex-col">
          {isRecording ? (
            <div className="flex items-center justify-between px-4 py-6 bg-blue-600/10 animate-pulse">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 bg-red-500 rounded-full animate-ping" />
                <span className="text-sm font-medium text-blue-400">{t.recording} {formatTime(recordingTime)}</span>
              </div>
              <button onClick={stopRecording} className="px-4 py-1.5 bg-red-500 text-white text-xs font-bold rounded-full">{t.stopAttach}</button>
            </div>
          ) : (
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit(); } }}
              placeholder={t.inputPlaceholder}
              className="w-full bg-transparent border-none focus:ring-0 text-slate-100 placeholder-slate-500 p-4 resize-none min-h-[56px] max-h-60 outline-none"
              rows={1}
            />
          )}
          
          <div className="flex items-center justify-between px-3 py-2 border-t border-slate-700/50 bg-slate-900/30">
            <div className="flex items-center gap-1">
              <button onClick={() => fileInputRef.current?.click()} className="p-2 text-slate-400 hover:text-blue-400"><Paperclip className="w-5 h-5" /></button>
              <button onClick={startRecording} disabled={isRecording} className={`p-2 ${isRecording ? 'text-red-500' : 'text-slate-400 hover:text-blue-400'}`}><Mic className="w-5 h-5" /></button>
            </div>
            <input type="file" ref={fileInputRef} className="hidden" multiple onChange={handleFileChange} accept="image/*,video/*,audio/*" />
            <span className="text-[10px] text-slate-600 font-medium uppercase tracking-tighter">{t.pressEnter}</span>
          </div>
        </div>

        <button onClick={handleSubmit} disabled={isLoading || (!text.trim() && attachments.length === 0)} className={`p-4 rounded-2xl flex items-center justify-center ${isLoading || (!text.trim() && attachments.length === 0) ? 'bg-slate-800 text-slate-600' : 'bg-blue-600 text-white shadow-lg shadow-blue-900/40'}`}>
          {isLoading ? <Loader2 className="w-6 h-6 animate-spin" /> : <Send className="w-6 h-6" />}
        </button>
      </div>
    </div>
  );
};

export default InputArea;
