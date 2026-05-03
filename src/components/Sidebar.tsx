import React from 'react';
import { CATEGORIZED_PROMPTS } from '../data/prompts';
import type { Prompt } from '../data/prompts';
import { BookOpen, Sparkles, User, FileSearch, Layout } from 'lucide-react';

interface SidebarProps {
  onSelectPrompt: (prompt: Prompt) => void;
  activePromptId?: string;
  onReset: () => void;
}

const getCategoryIcon = (categoryName: string) => {
  switch (categoryName) {
    case 'Polishing': return <Sparkles size={18} />;
    case 'Specialized Roles': return <User size={18} />;
    case 'Peer Review': return <FileSearch size={18} />;
    case 'Structural': return <Layout size={18} />;
    default: return <BookOpen size={18} />;
  }
};

export const Sidebar: React.FC<SidebarProps> = ({ onSelectPrompt, activePromptId, onReset }) => {
  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <h1 onClick={onReset} style={{ cursor: 'pointer' }}>Academic GPT</h1>
      </div>
      
      <div className="sidebar-content">
        {CATEGORIZED_PROMPTS.map((category) => (
          <div key={category.name} className="category-section">
            <div className="category-title">
              {getCategoryIcon(category.name)}
              <span>{category.name}</span>
            </div>
            <div className="prompt-list">
              {category.prompts.map((prompt) => (
                <button
                  key={prompt.id}
                  className={`prompt-item ${activePromptId === prompt.id ? 'active' : ''}`}
                  onClick={() => onSelectPrompt(prompt)}
                  title={prompt.description}
                >
                  {prompt.name}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="sidebar-footer">
        <p>© 2024 Academic Wrapper</p>
      </div>

      <style>{`
        .sidebar {
          width: 260px;
          height: 100vh;
          background: #202123;
          color: #ececf1;
          display: flex;
          flex-direction: column;
          border-right: 1px solid #4d4d4f;
        }
        .sidebar-header {
          padding: 1.5rem;
          border-bottom: 1px solid #4d4d4f;
        }
        .sidebar-header h1 {
          margin: 0;
          font-size: 1.25rem;
          color: white;
          text-align: left;
        }
        .sidebar-content {
          flex: 1;
          overflow-y: auto;
          padding: 1rem 0.5rem;
        }
        .category-section {
          margin-bottom: 1.5rem;
        }
        .category-title {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 0 0.75rem 0.5rem;
          font-size: 0.75rem;
          font-weight: 600;
          color: #8e8ea0;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        .prompt-list {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .prompt-item {
          text-align: left;
          padding: 10px 12px;
          border-radius: 6px;
          background: transparent;
          border: none;
          color: #d1d1d6;
          font-size: 0.875rem;
          cursor: pointer;
          transition: background 0.2s, color 0.2s;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .prompt-item:hover {
          background: #2b2c2f;
          color: white;
        }
        .prompt-item.active {
          background: #343541;
          color: white;
          font-weight: 500;
        }
        .sidebar-footer {
          padding: 1rem;
          font-size: 0.75rem;
          color: #8e8ea0;
          border-top: 1px solid #4d4d4f;
        }
      `}</style>
    </div>
  );
};
