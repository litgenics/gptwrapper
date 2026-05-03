import React, { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { Send, User, Bot, Trash2, Paperclip, X, FileText, Loader2, UploadCloud, ImageIcon } from 'lucide-react';
import type { Message } from '../services/openrouter';
import 'katex/dist/katex.min.css';

interface ChatAreaProps {
  messages: Message[];
  onSendMessage: (text: string) => void;
  isLoading: boolean;
  onClearChat: () => void;
  onFilesSelect: (files: FileList | File[]) => void;
  attachedFiles: Array<{ name: string; isExtracting: boolean; type?: 'text' | 'image' }>;
  onRemoveFile: (index: number) => void;
  isExtracting: boolean;
  analysisProgress: { current: number; total: number; isAnalyzing: boolean; stage?: 'extracting' | 'indexing' };
}

export const ChatArea: React.FC<ChatAreaProps> = ({ 
  messages, 
  onSendMessage, 
  isLoading, 
  onClearChat,
  onFilesSelect,
  attachedFiles,
  onRemoveFile,
  isExtracting,
  analysisProgress
}) => {
  const [input, setInput] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading, analysisProgress.isAnalyzing]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if ((input.trim() || attachedFiles.length > 0) && !isLoading && !isExtracting && !analysisProgress.isAnalyzing) {
      onSendMessage(input.trim());
      setInput('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      onFilesSelect(files);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = () => {
    setIsDragging(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      onFilesSelect(files);
    }
  };

  return (
    <div 
      className="chat-area" 
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      {isDragging && (
        <div className="drop-overlay">
          <UploadCloud size={64} className="bounce" />
          <h3>Drop your documents and images here</h3>
        </div>
      )}

      <div className="chat-header">
        <h2>Conversation</h2>
        <button className="icon-button" onClick={onClearChat} title="Clear conversation">
          <Trash2 size={18} />
        </button>
      </div>

      <div className="messages-container">
        {messages.length === 0 && (
          <div className="empty-state">
            <Bot size={48} className="empty-icon" />
            <h3>Welcome to Academic GPT</h3>
            <p>Select a prompt, drag & drop files, or start typing to begin.</p>
          </div>
        )}
        {messages.map((msg, i) => (
          <div key={i} className={`message-row ${msg.role}`}>
            <div className="message-avatar">
              {msg.role === 'user' ? <User size={20} /> : <Bot size={20} />}
            </div>
            <div className="message-content">
              {typeof msg.content === 'string' ? (
                <ReactMarkdown
                  remarkPlugins={[remarkGfm, remarkMath]}
                  rehypePlugins={[rehypeKatex]}
                  components={{
                    table: ({node, ...props}) => (
                      <div className="table-wrapper"><table {...props} /></div>
                    ),
                    code({node, inline, className, children, ...props}: any) {
                      return <code className={className} {...props}>{children}</code>
                    }
                  }}
                >
                  {msg.content}
                </ReactMarkdown>
              ) : (
                <div className="multi-modal-content">
                  {msg.content.map((part, idx) => (
                    part.type === 'text' ? (
                      <ReactMarkdown key={idx} remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                        {part.text || ''}
                      </ReactMarkdown>
                    ) : (
                      <img key={idx} src={part.image_url.url} alt="Uploaded content" className="chat-image" />
                    )
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
        {analysisProgress.isAnalyzing && (
          <div className="message-row assistant analysis">
            <div className="message-avatar">
              <Bot size={20} />
            </div>
            <div className="message-content">
              <div className="analysis-status">
                <Loader2 className="spin" size={16} />
                <span>
                  {analysisProgress.stage === 'extracting' 
                    ? `Extracting text: ${analysisProgress.current} of ${analysisProgress.total}...`
                    : `Indexing documents: ${analysisProgress.current} of ${analysisProgress.total}...`}
                </span>
              </div>
            </div>
          </div>
        )}
        {isLoading && !analysisProgress.isAnalyzing && (
          <div className="message-row assistant loading">
            <div className="message-avatar">
              <Bot size={20} />
            </div>
            <div className="message-content">
              <div className="typing-indicator">
                <span></span><span></span><span></span>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="input-container">
        <div className="input-form-wrapper">
          {attachedFiles.length > 0 && (
            <div className="attachments-list">
              {attachedFiles.map((file, idx) => (
                <div key={`${file.name}-${idx}`} className={`attachment-pill ${file.type === 'image' ? 'image-pill' : ''}`}>
                  {file.type === 'image' ? <ImageIcon size={12} /> : <FileText size={12} />}
                  <span className="file-name">{file.name}</span>
                  {file.isExtracting ? (
                    <Loader2 className="spin" size={12} />
                  ) : (
                    <button className="remove-file" onClick={() => onRemoveFile(idx)}>
                      <X size={12} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
          <form onSubmit={handleSubmit} className="input-form">
            <button 
              type="button" 
              className="attachment-button" 
              onClick={() => fileInputRef.current?.click()}
              disabled={isLoading || isExtracting || analysisProgress.isAnalyzing || attachedFiles.length >= 20}
              title={attachedFiles.length >= 20 ? "Limit of 20 files reached" : "Attach documents/images"}
            >
              <Paperclip size={18} />
            </button>
            <input 
              type="file" 
              ref={fileInputRef} 
              style={{ display: 'none' }} 
              onChange={handleFileChange}
              accept=".pdf,.docx,.txt,.md,image/*"
              multiple
            />
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={analysisProgress.isAnalyzing ? "Deep Analysis in progress..." : "Ask a question about your documents..."}
              rows={1}
              disabled={isLoading || analysisProgress.isAnalyzing}
            />
            <button type="submit" disabled={(!input.trim() && attachedFiles.length === 0) || isLoading || isExtracting || analysisProgress.isAnalyzing} className="send-button">
              <Send size={18} />
            </button>
          </form>
        </div>
        <p className="input-hint">Drag & drop files to upload. Press Enter to send.</p>
      </div>

      <style>{`
        .chat-area {
          flex: 1;
          display: flex;
          flex-direction: column;
          background: #343541;
          height: 100vh;
          position: relative;
        }
        .drop-overlay {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(16, 163, 127, 0.9);
          z-index: 100;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          color: white;
          backdrop-filter: blur(4px);
        }
        .drop-overlay h3 {
          margin-top: 1rem;
          font-size: 1.5rem;
        }
        .bounce {
          animation: bounce 2s infinite;
        }
        @keyframes bounce {
          0%, 20%, 50%, 80%, 100% {transform: translateY(0);}
          40% {transform: translateY(-20px);}
          60% {transform: translateY(-10px);}
        }
        .chat-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 0.75rem 1.5rem;
          background: #343541;
          border-bottom: 1px solid rgba(0,0,0,0.1);
          color: white;
        }
        .chat-header h2 {
          font-size: 1rem;
          margin: 0;
        }
        .messages-container {
          flex: 1;
          overflow-y: auto;
          display: flex;
          flex-direction: column;
        }
        .empty-state {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          color: #8e8ea0;
          padding: 2rem;
          text-align: center;
        }
        .empty-icon {
          margin-bottom: 1rem;
          opacity: 0.5;
        }
        .message-row {
          display: flex;
          gap: 1.5rem;
          padding: 1.5rem;
          border-bottom: 1px solid rgba(0,0,0,0.1);
        }
        .message-row.user {
          background: #343541;
        }
        .message-row.assistant {
          background: #444654;
        }
        .message-avatar {
          width: 30px;
          height: 30px;
          border-radius: 4px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #10a37f;
          color: white;
          flex-shrink: 0;
        }
        .message-row.user .message-avatar {
          background: #5436da;
        }
        .message-content {
          flex: 1;
          color: #d1d1d6;
          line-height: 1.6;
          font-size: 1rem;
          overflow-x: auto;
        }
        .message-content p {
          margin-bottom: 1rem;
        }
        .message-content p:last-child {
          margin-bottom: 0;
        }
        .chat-image {
          max-width: 100%;
          max-height: 400px;
          border-radius: 8px;
          margin-top: 10px;
          border: 1px solid #4d4d4f;
        }
        .table-wrapper {
          overflow-x: auto;
          margin: 1rem 0;
        }
        table {
          border-collapse: collapse;
          width: 100%;
          border: 1px solid #4d4d4f;
        }
        th, td {
          border: 1px solid #4d4d4f;
          padding: 8px 12px;
          text-align: left;
        }
        th {
          background: rgba(255,255,255,0.05);
        }
        .analysis-status {
          display: flex;
          align-items: center;
          gap: 10px;
          color: #c084fc;
          font-weight: 500;
        }
        .input-container {
          padding: 1.5rem;
          background: linear-gradient(180deg, rgba(52,53,65,0) 0%, #343541 50%);
        }
        .input-form-wrapper {
          max-width: 800px;
          margin: 0 auto;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .attachments-list {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          max-height: 100px;
          overflow-y: auto;
          padding: 4px;
        }
        .attachment-pill {
          background: #40414f;
          border: 1px solid #4d4d4f;
          border-radius: 6px;
          padding: 3px 8px;
          display: flex;
          align-items: center;
          gap: 6px;
          color: #d1d1d6;
          font-size: 0.75rem;
        }
        .image-pill {
          border-color: #10a37f;
          color: #10a37f;
        }
        .file-name {
          max-width: 120px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .remove-file {
          background: transparent;
          border: none;
          color: #8e8ea0;
          cursor: pointer;
          padding: 2px;
          display: flex;
          align-items: center;
        }
        .remove-file:hover {
          color: white;
        }
        .input-form {
          position: relative;
          background: #40414f;
          border-radius: 12px;
          box-shadow: 0 0 15px rgba(0,0,0,0.1);
          border: 1px solid rgba(0,0,0,0.1);
          padding: 8px;
          display: flex;
          align-items: flex-end;
          gap: 4px;
        }
        .attachment-button {
          background: transparent;
          border: none;
          color: #8e8ea0;
          cursor: pointer;
          padding: 6px;
          border-radius: 6px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .attachment-button:hover:not(:disabled) {
          color: white;
          background: rgba(255,255,255,0.05);
        }
        .attachment-button:disabled {
          opacity: 0.5;
          cursor: default;
        }
        textarea {
          flex: 1;
          background: transparent;
          border: none;
          color: white;
          padding: 8px 4px;
          resize: none;
          font-family: inherit;
          font-size: 1rem;
          max-height: 200px;
          outline: none;
        }
        .send-button {
          background: #10a37f;
          color: white;
          border: none;
          border-radius: 6px;
          padding: 6px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: background 0.2s;
        }
        .send-button:disabled {
          background: transparent;
          color: #4d4d4f;
          cursor: default;
        }
        .input-hint {
          text-align: center;
          font-size: 0.75rem;
          color: #8e8ea0;
          margin-top: 0.75rem;
        }
        .icon-button {
          background: transparent;
          border: none;
          color: #8e8ea0;
          cursor: pointer;
          padding: 4px;
          border-radius: 4px;
        }
        .icon-button:hover {
          color: white;
          background: rgba(255,255,255,0.1);
        }
        .typing-indicator {
          display: flex;
          gap: 4px;
          align-items: center;
          height: 24px;
        }
        .typing-indicator span {
          width: 6px;
          height: 6px;
          background: #8e8ea0;
          border-radius: 50%;
          display: inline-block;
          animation: bounce 1.4s infinite ease-in-out both;
        }
        .typing-indicator span:nth-child(1) { animation-delay: -0.32s; }
        .typing-indicator span:nth-child(2) { animation-delay: -0.16s; }
        @keyframes bounce {
          0%, 80%, 100% { transform: scale(0); }
          40% { transform: scale(1.0); }
        }
        .spin {
          animation: spin 1s linear infinite;
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};
