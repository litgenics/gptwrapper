export interface VectorEntry {
  id: string;
  vector: number[];
  text: string;
  fileName: string;
}

export function cosineSimilarity(vecA: number[], vecB: number[]): number {
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  
  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  
  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

export class VectorStore {
  private entries: VectorEntry[] = [];

  addEntries(entries: VectorEntry[]) {
    this.entries.push(...entries);
  }

  clear() {
    this.entries = [];
  }

  search(queryVector: number[], limit: number = 5): VectorEntry[] {
    const results = this.entries.map(entry => ({
      ...entry,
      similarity: cosineSimilarity(queryVector, entry.vector)
    }));

    return results
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, limit);
  }

  getEntries() {
    return this.entries;
  }
}

export const globalVectorStore = new VectorStore();
