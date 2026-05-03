import { useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { ChatArea } from './components/ChatArea';
import { ApiKeyModal } from './components/ApiKeyModal';
import type { Prompt } from './data/prompts';
import { streamChatCompletion, createChatCompletion } from './services/openrouter';
import type { Message, MessageContentPart } from './services/openrouter';
import { extractTextFromFile } from './services/fileExtractor';
import type { ExtractedFile } from './services/fileExtractor';
import './App.css';

function App() {
  const [apiKey, setApiKey] = useState<string | null>(localStorage.getItem('openrouter_api_key'));
  const [messages, setMessages] = useState<Message[]>([]);
  const [activePrompt, setActivePrompt] = useState<Prompt | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  
  // Multi-file state
  const [attachedFiles, setAttachedFiles] = useState<ExtractedFile[]>([]);
  const [isExtracting, setIsExtracting] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState({ current: 0, total: 0, isAnalyzing: false });

  // Default model - gpt-4o-mini supports vision
  const MODEL = 'openai/gpt-4o-mini';

  const handleSaveKey = (key: string) => {
    localStorage.setItem('openrouter_api_key', key);
    setApiKey(key);
  };

  const handleSelectPrompt = (prompt: Prompt) => {
    setActivePrompt(prompt);
    setMessages([
      { role: 'system', content: prompt.content }
    ]);
  };

  const handleReset = () => {
    setActivePrompt(null);
    setMessages([]);
    setAttachedFiles([]);
    setAnalysisProgress({ current: 0, total: 0, isAnalyzing: false });
  };

  const handleFilesSelect = async (files: FileList | File[]) => {
    setIsExtracting(true);
    const newFiles: ExtractedFile[] = [];
    const remainingSlots = 20 - attachedFiles.length;
    const filesToProcess = Array.from(files).slice(0, remainingSlots);

    if (files.length > remainingSlots) {
      alert(`Limit of 20 files reached. Only the first ${remainingSlots} files were added.`);
    }

    for (const file of filesToProcess) {
      try {
        const extracted = await extractTextFromFile(file);
        newFiles.push(extracted);
      } catch (error) {
        console.error('Error extracting text:', error);
        alert(error instanceof Error ? error.message : `Failed to extract text from ${file.name}`);
      }
    }

    setAttachedFiles(prev => [...prev, ...newFiles]);
    setIsExtracting(false);
  };

  const handleRemoveFile = (index: number) => {
    setAttachedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleSendMessage = async (text: string) => {
    if (!apiKey) return;

    setIsLoading(true);
    const summaries: string[] = [];
    const textFiles = attachedFiles.filter(f => f.type === 'text');
    const imageFiles = attachedFiles.filter(f => f.type === 'image');

    // Phase 1: Understanding Loop (Individual Document Analysis) - Only for text
    if (textFiles.length > 0) {
      setAnalysisProgress({ current: 0, total: textFiles.length, isAnalyzing: true });
      
      for (let i = 0; i < textFiles.length; i++) {
        setAnalysisProgress(prev => ({ ...prev, current: i + 1 }));
        const file = textFiles[i];
        
        try {
          const analysisPrompt = `Analyze and summarize the following document, extracting key findings, methodologies, and concepts relevant to this academic context. 
          
          Document Name: ${file.name}
          
          Content:
          ${file.content?.slice(0, 50000)}
          
          User Request Context: ${text || (activePrompt ? activePrompt.name : 'General academic analysis')}`;

          const response = await createChatCompletion(apiKey, {
            model: MODEL,
            messages: [{ role: 'user', content: analysisPrompt }],
            stream: false
          });
          
          const data = await response.json();
          const summary = data.choices?.[0]?.message?.content || `[Failed to analyze ${file.name}]`;
          summaries.push(`--- SUMMARY OF ${file.name} ---\n${summary}`);
        } catch (error) {
          console.error(`Error analyzing ${file.name}:`, error);
          summaries.push(`--- ERROR ANALYZING ${file.name} ---\nCould not process this document.`);
        }
      }
      setAnalysisProgress(prev => ({ ...prev, isAnalyzing: false }));
    }

    // Phase 2: Synthesis & Response (Vision Supported)
    let finalPromptText = text;
    if (summaries.length > 0) {
      finalPromptText = `Based on the following ${summaries.length} document summaries, please address the user's request. 
      Ensure your response is comprehensive and synthesizes information from all relevant documents.
      
      --- DOCUMENT SUMMARIES ---
      ${summaries.join('\n\n')}
      
      --- USER REQUEST ---
      ${text || 'Please provide a comprehensive synthesis and analysis of these documents.'}`;
    }

    // Construct Multi-modal content
    const finalContent: MessageContentPart[] = [
      { type: 'text', text: finalPromptText || (imageFiles.length > 0 ? 'Analyze these images.' : '') }
    ];

    imageFiles.forEach(img => {
      if (img.base64) {
        finalContent.push({
          type: 'image_url',
          image_url: { url: img.base64 }
        });
      }
    });

    const uiContent: MessageContentPart[] = [
      { 
        type: 'text', 
        text: attachedFiles.length > 0 
          ? `📎 **${attachedFiles.length} files** uploaded (${textFiles.length} docs, ${imageFiles.length} images).\n\n${text}` 
          : text 
      }
    ];

    imageFiles.forEach(img => {
      if (img.base64) {
        uiContent.push({
          type: 'image_url',
          image_url: { url: img.base64 }
        });
      }
    });

    const apiMessage: Message = { role: 'user', content: finalContent };
    const uiMessage: Message = { role: 'user', content: uiContent };

    const updatedMessagesForApi = [...messages, apiMessage];
    setMessages(prev => [...prev, uiMessage]);
    setAttachedFiles([]); // Clear after sending

    try {
      let assistantContent = '';
      const stream = streamChatCompletion(apiKey, {
        model: MODEL,
        messages: updatedMessagesForApi,
      });

      setMessages(prev => [...prev, { role: 'assistant', content: '' }]);

      for await (const chunk of stream) {
        assistantContent += chunk;
        setMessages(prev => {
          const newMsgs = [...prev];
          newMsgs[newMsgs.length - 1] = { role: 'assistant', content: assistantContent };
          return newMsgs;
        });
      }
    } catch (error) {
      console.error('Error in chat:', error);
      alert(error instanceof Error ? error.message : 'An error occurred');
    } finally {
      setIsLoading(false);
      setAnalysisProgress({ current: 0, total: 0, isAnalyzing: false });
    }
  };

  const handleClearChat = () => {
    if (activePrompt) {
      setMessages([{ role: 'system', content: activePrompt.content }]);
    } else {
      setMessages([]);
    }
  };

  return (
    <div className="app-container">
      {!apiKey && <ApiKeyModal onSave={handleSaveKey} />}
      
      <Sidebar 
        onSelectPrompt={handleSelectPrompt} 
        activePromptId={activePrompt?.id}
        onReset={handleReset}
      />
      
      <main className="main-content">
        <ChatArea 
          messages={messages.filter(m => m.role !== 'system')} 
          onSendMessage={handleSendMessage}
          isLoading={isLoading}
          onClearChat={handleClearChat}
          onFilesSelect={handleFilesSelect}
          attachedFiles={attachedFiles.map(f => ({ name: f.name, isExtracting: false, type: f.type }))}
          onRemoveFile={handleRemoveFile}
          isExtracting={isExtracting}
          analysisProgress={analysisProgress}
        />
      </main>

      <style>{`
        .app-container {
          display: flex;
          height: 100vh;
          width: 100vw;
          overflow: hidden;
        }
        .main-content {
          flex: 1;
          display: flex;
          flex-direction: column;
        }
      `}</style>
    </div>
  );
}

export default App;
