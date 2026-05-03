import { useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { ChatArea } from './components/ChatArea';
import { ApiKeyModal } from './components/ApiKeyModal';
import type { Prompt } from './data/prompts';
import { streamChatCompletion } from './services/openrouter';
import type { Message, MessageContentPart } from './services/openrouter';
import { extractTextFromFile } from './services/fileExtractor';
import type { ExtractedFile } from './services/fileExtractor';
import { createEmbeddings } from './services/embeddings';
import { globalVectorStore } from './services/vectorStore';
import './App.css';

function App() {
  const [apiKey, setApiKey] = useState<string | null>(localStorage.getItem('openrouter_api_key'));
  const [messages, setMessages] = useState<Message[]>([]);
  const [activePrompt, setActivePrompt] = useState<Prompt | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  
  // Multi-file state
  const [attachedFiles, setAttachedFiles] = useState<ExtractedFile[]>([]);
  const [isExtracting, setIsExtracting] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState({ current: 0, total: 0, isAnalyzing: false, stage: 'extracting' });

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
    globalVectorStore.clear();
    setAnalysisProgress({ current: 0, total: 0, isAnalyzing: false, stage: 'extracting' });
  };

  const handleFilesSelect = async (files: FileList | File[]) => {
    if (!apiKey) return;
    setIsExtracting(true);
    const newFiles: ExtractedFile[] = [];
    const remainingSlots = 20 - attachedFiles.length;
    const filesToProcess = Array.from(files).slice(0, remainingSlots);

    if (files.length > remainingSlots) {
      alert(`Limit of 20 files reached. Only the first ${remainingSlots} files were added.`);
    }

    setAnalysisProgress({ current: 0, total: filesToProcess.length, isAnalyzing: true, stage: 'extracting' });

    for (let i = 0; i < filesToProcess.length; i++) {
      const file = filesToProcess[i];
      setAnalysisProgress(prev => ({ ...prev, current: i + 1 }));
      try {
        const extracted = await extractTextFromFile(file);
        newFiles.push(extracted);
      } catch (error) {
        console.error('Error extracting text:', error);
        alert(error instanceof Error ? error.message : `Failed to extract text from ${file.name}`);
      }
    }

    // Embedding Stage
    const textFiles = newFiles.filter(f => f.type === 'text' && f.chunks && f.chunks.length > 0);
    if (textFiles.length > 0) {
      setAnalysisProgress({ current: 0, total: textFiles.length, isAnalyzing: true, stage: 'indexing' });
      
      for (let i = 0; i < textFiles.length; i++) {
        setAnalysisProgress(prev => ({ ...prev, current: i + 1 }));
        const file = textFiles[i];
        try {
          const embeddings = await createEmbeddings(apiKey, file.chunks!);
          const entries = file.chunks!.map((chunk, idx) => ({
            id: `${file.name}-${idx}`,
            vector: embeddings[idx],
            text: chunk,
            fileName: file.name
          }));
          globalVectorStore.addEntries(entries);
        } catch (error) {
          console.error(`Error indexing ${file.name}:`, error);
        }
      }
    }

    setAttachedFiles(prev => [...prev, ...newFiles]);
    setIsExtracting(false);
    setAnalysisProgress(prev => ({ ...prev, isAnalyzing: false }));
  };

  const handleRemoveFile = (index: number) => {
    // Note: In a real app, we'd remove from globalVectorStore too.
    // For this prototype, we'll keep it simple or clear everything on reset.
    setAttachedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleSendMessage = async (text: string) => {
    if (!apiKey) return;

    setIsLoading(true);
    const textFiles = attachedFiles.filter(f => f.type === 'text');
    const imageFiles = attachedFiles.filter(f => f.type === 'image');

    // RAG Phase: Search for relevant chunks
    let contextualInfo = '';
    if (globalVectorStore.getEntries().length > 0) {
      try {
        const queryVector = await createEmbeddings(apiKey, text || 'summarize');
        const relevantChunks = globalVectorStore.search(queryVector[0], 10);
        
        if (relevantChunks.length > 0) {
          contextualInfo = "\n\n--- RELEVANT CONTEXT FROM DOCUMENTS ---\n" + 
            relevantChunks.map(c => `[From ${c.fileName}]: ${c.text}`).join('\n\n');
        }
      } catch (error) {
        console.error('RAG Search failed:', error);
      }
    }

    // Synthesis & Response (Vision Supported)
    let finalPromptText = text;
    if (contextualInfo) {
      finalPromptText = `Use the provided context to answer the user's request. If the answer is not in the context, use your general knowledge but prioritize the context.
      
      ${contextualInfo}
      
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
    
    // We'll keep attached files for now so the user can keep chatting with them
    // setAttachedFiles([]); 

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
      setAnalysisProgress(prev => ({ ...prev, isAnalyzing: false }));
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
