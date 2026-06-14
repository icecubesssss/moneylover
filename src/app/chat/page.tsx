/* eslint-disable @next/next/no-img-element */
/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';


import { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Loader2, Mic, Image as ImageIcon, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Card } from '@/components/ui/card';
import { motion, AnimatePresence } from 'framer-motion';

type Message = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  isError?: boolean;
  image?: string; // base64 preview
};

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content: 'Chào bạn! Mình là trợ lý AI. Bạn hãy nhập, nói (Voice), hoặc chụp ảnh (Bill/Hoá đơn) để ghi nhận chi tiêu nhé.',
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, selectedImage]);

  // Xử lý Voice (Web Speech API)
  const startRecording = () => {
    setIsRecording(true); // Immediate visual feedback
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Trình duyệt của bạn không hỗ trợ nhận diện giọng nói!');
      setIsRecording(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'vi-VN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsRecording(true);
    };

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setInput((prev) => prev + (prev ? ' ' : '') + transcript);
    };

    recognition.onerror = (event: any) => {
      console.error('Speech recognition error', event.error);
      setIsRecording(false);
    };

    recognition.onend = () => {
      setIsRecording(false);
    };

    try {
      recognition.start();
    } catch (e) {
      console.error(e);
      setIsRecording(false);
    }
  };

  // Xử lý chọn ảnh
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setSelectedImage(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if ((!input.trim() && !selectedImage) || isLoading) return;

    const userMessage: Message = { 
      id: Date.now().toString(), 
      role: 'user', 
      content: input || 'Đã gửi một hình ảnh.',
      image: selectedImage || undefined
    };

    setMessages((prev) => [...prev, userMessage]);
    
    // Lưu lại data trước khi reset form
    const messageToSend = input;
    const imageToSend = selectedImage;
    
    setInput('');
    setSelectedImage(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setIsLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          message: messageToSend,
          imageBase64: imageToSend
        }),
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Có lỗi xảy ra');
      }

      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: `✅ Đã ghi nhận: ${data.data.note} (${data.data.amount.toLocaleString()}đ) vào mục ${data.data.category}.`,
        },
      ]);
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Lỗi không xác định';
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: '❌ Lỗi: ' + errorMessage,
          isError: true,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100dvh-7rem)] md:h-[calc(100dvh-4rem)] w-full max-w-2xl mx-auto">
      <div className="mb-4">
        <h1 className="text-2xl font-bold tracking-tight">AI Assistant</h1>
        <p className="text-sm text-muted-foreground">Nhập text, giọng nói hoặc hình ảnh hoá đơn.</p>
      </div>

      <Card className="flex-1 overflow-hidden flex flex-col bg-background/50 backdrop-blur-sm border-primary/10 relative">
        <ScrollArea className="flex-1 p-4" ref={scrollRef}>
          <div className="space-y-4 pb-4">
            <AnimatePresence initial={false}>
              {messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
                >
                  <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                    msg.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                  }`}>
                    {msg.role === 'user' ? <User size={16} /> : <Bot size={16} />}
                  </div>
                  <div className={`rounded-2xl px-4 py-2 max-w-[80%] text-sm flex flex-col gap-2 ${
                    msg.role === 'user' 
                      ? 'bg-primary text-primary-foreground' 
                      : msg.isError 
                        ? 'bg-destructive/10 text-destructive'
                        : 'bg-muted'
                  }`}>
                    {msg.image && (
                      <img src={msg.image} alt="Upload" className="max-w-full h-auto rounded-md max-h-48 object-cover" />
                    )}
                    {msg.content && <span>{msg.content}</span>}
                  </div>
                </motion.div>
              ))}
              {isLoading && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex gap-3"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
                    <Bot size={16} />
                  </div>
                  <div className="rounded-2xl bg-muted px-4 py-2 flex items-center gap-2">
                    <Loader2 size={14} className="animate-spin" />
                    <span className="text-sm text-muted-foreground">Đang xử lý...</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </ScrollArea>

        {selectedImage && (
          <div className="absolute bottom-20 left-4 p-2 bg-background border rounded-lg shadow-lg flex items-start gap-2">
            <img src={selectedImage} alt="Preview" className="h-16 w-16 object-cover rounded" />
            <button 
              onClick={() => { setSelectedImage(null); if(fileInputRef.current) fileInputRef.current.value = ''; }}
              className="bg-muted rounded-full p-1 hover:bg-destructive/20"
              title="Xóa ảnh"
              aria-label="Xóa ảnh"
            >
              <X size={14} />
            </button>
          </div>
        )}

        <div className="p-3 border-t bg-background/80 backdrop-blur-md">
          <form onSubmit={handleSubmit} className="flex gap-2 items-center">
            <input 
              type="file" 
              accept="image/*" 
              className="hidden" 
              ref={fileInputRef}
              onChange={handleImageChange}
              title="Upload image"
              aria-label="Upload image"
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="rounded-full shrink-0"
              onClick={() => fileInputRef.current?.click()}
              title="Chọn hình ảnh hóa đơn"
              aria-label="Chọn hình ảnh hóa đơn"
            >
              <ImageIcon size={18} />
            </Button>

            <Button
              type="button"
              variant={isRecording ? "destructive" : "outline"}
              size="icon"
              className={`rounded-full shrink-0 ${isRecording ? 'animate-pulse' : ''}`}
              onClick={startRecording}
              title="Nhập bằng giọng nói"
              aria-label="Nhập bằng giọng nói"
            >
              <Mic size={18} />
            </Button>

            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Nay uống cà phê 45k..."
              className="flex-1 rounded-full bg-muted/50 border-transparent focus-visible:ring-primary/20"
              disabled={isLoading || isRecording}
            />
            <Button 
              type="submit" 
              size="icon" 
              className="rounded-full shrink-0 shadow-md transition-transform active:scale-95" 
              disabled={(!input.trim() && !selectedImage) || isLoading}
              title="Gửi"
              aria-label="Gửi"
            >
              <Send size={18} />
            </Button>
          </form>
        </div>
      </Card>
    </div>
  );
}
