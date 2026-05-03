export interface Prompt {
  id: string;
  name: string;
  description: string;
  content: string;
}

export interface Category {
  name: string;
  prompts: Prompt[];
}

export const CATEGORIZED_PROMPTS: Category[] = [
  {
    name: "Polishing",
    prompts: [
      {
        id: "polish-academic",
        name: "Academic Polishing",
        description: "Polish the writing to meet academic standards.",
        content: "Please polish the following text to meet a high academic style. Ensure the language is formal, precise, and objective. Maintain all LaTeX commands and mathematical expressions as they are. After the polished text, please provide a markdown table listing the major modifications made and the rationale for each."
      }
    ]
  },
  {
    name: "Specialized Roles",
    prompts: [
      {
        id: "role-harvard-researcher",
        name: "Harvard Researcher",
        description: "Act as a senior researcher from Harvard University.",
        content: "You are acting as a senior researcher at Harvard University with expertise in academic writing and methodology. Please review the following content and provide insights, critiques, and suggestions for improvement from this perspective."
      },
      {
        id: "role-journal-editor",
        name: "Journal Editor",
        description: "Act as an editor for a top-tier academic journal.",
        content: "You are an editor for a prestigious academic journal. Evaluate the following manuscript for its contribution to the field, clarity of expression, and adherence to academic rigorousness. Provide a summary of whether it meets the standards for publication."
      }
    ]
  },
  {
    name: "Peer Review",
    prompts: [
      {
        id: "review-paper-reviewer",
        name: "Paper Reviewer",
        description: "Comprehensive peer review of an academic paper.",
        content: "Act as a peer reviewer for a scientific journal. Please provide a detailed review of the following text. Your review should include:\n1. A brief summary/explanation of the paper's core message.\n2. A list of key strengths.\n3. A list of weaknesses or areas for improvement.\n4. Ten critical questions for the authors to address to improve the paper's quality and impact."
      }
    ]
  },
  {
    name: "Structural",
    prompts: [
      {
        id: "structure-optimizer",
        name: "Structural Optimizer",
        description: "Improve the logical flow and structure of the document.",
        content: "Analyze the structure of the following text. Suggest improvements to the logical flow, transitions between sections, and the overall organization to enhance readability and impact."
      }
    ]
  }
];
