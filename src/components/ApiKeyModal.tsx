import React, { useState } from 'react';
import { Key } from 'lucide-react';

interface ApiKeyModalProps {
  onSave: (key: string) => void;
}

export const ApiKeyModal: React.FC<ApiKeyModalProps> = ({ onSave }) => {
  const [key, setKey] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (key.trim()) {
      onSave(key.trim());
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <Key className="icon" />
          <h2>Enter OpenRouter API Key</h2>
        </div>
        <p>Your key is stored locally in your browser and never sent to our servers.</p>
        <form onSubmit={handleSubmit}>
          <input
            type="password"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder="sk-or-v1-..."
            required
            autoFocus
          />
          <button type="submit" className="primary-button">Save Key</button>
        </form>
        <div className="modal-footer">
          <a href="https://openrouter.ai/keys" target="_blank" rel="noopener noreferrer">
            Get an API key from OpenRouter
          </a>
        </div>
      </div>

      <style>{`
        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.7);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          backdrop-filter: blur(4px);
        }
        .modal-content {
          background: var(--bg);
          padding: 2rem;
          border-radius: 12px;
          width: 100%;
          max-width: 450px;
          border: 1px solid var(--border);
          box-shadow: var(--shadow);
          text-align: left;
        }
        .modal-header {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 1rem;
        }
        .modal-header h2 {
          margin: 0;
          font-size: 1.5rem;
        }
        .icon {
          color: var(--accent);
        }
        p {
          font-size: 0.9rem;
          color: var(--text);
          margin-bottom: 1.5rem;
        }
        input {
          width: 100%;
          padding: 12px;
          border-radius: 8px;
          border: 1px solid var(--border);
          background: var(--code-bg);
          color: var(--text-h);
          margin-bottom: 1.5rem;
          font-size: 1rem;
          box-sizing: border-box;
        }
        .primary-button {
          width: 100%;
          padding: 12px;
          border-radius: 8px;
          border: none;
          background: var(--accent);
          color: white;
          font-weight: 600;
          cursor: pointer;
          transition: opacity 0.2s;
        }
        .primary-button:hover {
          opacity: 0.9;
        }
        .modal-footer {
          margin-top: 1rem;
          text-align: center;
          font-size: 0.8rem;
        }
        .modal-footer a {
          color: var(--accent);
          text-decoration: none;
        }
      `}</style>
    </div>
  );
};
