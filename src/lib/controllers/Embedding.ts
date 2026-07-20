
import { FeatureExtractionPipeline, pipeline } from '@huggingface/transformers';

type quantType = "q8" | "auto" | "fp32" | "fp16"
type poolingType = "none" | "mean" | "cls" | "first_token" | "eos" | "last_token"

abstract class Embedding {

    modelName: string;
    quant: quantType;
    pooling: poolingType
    extractor?: FeatureExtractionPipeline;
    targetDim = 768

    constructor(modelName: string, quant: quantType, pooling: poolingType) {
        this.modelName = modelName
        this.quant = quant
        this.pooling = pooling
    }

    async getExtractor() {
        if (!this.extractor) {
            console.log("Downloading")
            this.extractor = await pipeline('feature-extraction', this.modelName, { dtype: this.quant });
            console.log("Downloaded")
        }
        return this.extractor;
    }

    async embed(formattedText: string) {
        const ext = await this.getExtractor();

        const output = await ext(formattedText, {
            pooling: this.pooling,
            normalize: true
        });

        return Array.from(output.data) as number[]
    }

    truncate(vector: number[]): number[] {
        const truncated = vector.slice(0, this.targetDim);

        const squareSum = truncated.reduce((sum, val) => sum + val * val, 0);
        const norm = Math.sqrt(squareSum);
        
        return norm === 0 ? truncated : truncated.map(val => val / norm);
    }

    abstract embedDocument(title: string, content: string): Promise<number[]>
    abstract embedQuery(query: string): Promise<number[]>
}

class GemmaEmbedding extends Embedding {
    // 768
    constructor(quant: quantType) {
        super('onnx-community/embeddinggemma-300m-ONNX', quant, 'mean')
    }

    async embedDocument(title: string, content: string): Promise<number[]> {
        const formattedText = `title: ${title} | text: ${content}`
        return this.embed(formattedText)
    }

    async embedQuery(query: string): Promise<number[]> {
        const formattedText = `task: Given the following query, retrieve relevant document that reply this query | query: ${query}`
        return this.embed(formattedText)
    }
}

class QwenEmbedding extends Embedding {
    // 1024
    constructor(quant: quantType) {
        super('onnx-community/Qwen3-Embedding-0.6B-ONNX', quant, 'last_token')
    }

    async embedDocument(title: string, content: string): Promise<number[]> {
        const formattedText = `title: ${title} | text: ${content}`
        return this.embed(formattedText)
    }

    async embedQuery(query: string): Promise<number[]> {
        const formattedText = `Instruct: Given the following query, retrieve relevant document that reply this query\nQuery: ${query}`
        return this.embed(formattedText)
    }
}

class PerplexityEmbedding extends Embedding {
    // 1024
    constructor(quant: quantType) {
        super('perplexity-ai/pplx-embed-v1-0.6b/onnx', quant, 'last_token')
    }

    async embedDocument(title: string, content: string): Promise<number[]> {
        const formattedText = `title: ${title} | text: ${content}`
        return this.embed(formattedText)
    }

    async embedQuery(query: string): Promise<number[]> {
        return this.embed(query)
    }
}

export let embedding: Embedding = new GemmaEmbedding('q8')


