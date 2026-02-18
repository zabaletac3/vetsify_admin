import { Injectable, Logger } from '@nestjs/common';
import { ChatOpenAI } from '@langchain/openai';
import constants from 'src/constants';

@Injectable()
export class OpenRouterLangChainProvider {
  private readonly logger = new Logger(OpenRouterLangChainProvider.name);
  private readonly llm: ChatOpenAI;

  constructor() {
    this.llm = new ChatOpenAI({
      // modelName: 'nvidia/nemotron-nano-12b-v2-vl:free',
      // modelName: 'nousresearch/hermes-3-llama-3.1-405b:free',
      modelName: 'nousresearch/hermes-3-llama-3.1-405b:free',

      apiKey: constants.OPEN_ROUTER_API_KEY,
      configuration: {
        baseURL: 'https://openrouter.ai/api/v1',
        defaultHeaders: {
          'HTTP-Referer': 'https://lideris.com', // Required for OpenRouter rankings
          'X-Title': 'Lideris API', // Optional: App name
        },
      },
      temperature: 0,
      maxRetries: 2,
      callbacks: [
        {
          handleLLMStart: (_, prompts) => {
            this.logger.debug(`🧠 Prompt: ${prompts?.[0]?.slice(0, 200)}`);
          },
          handleLLMEnd: (output) => {
            const usage = output.llmOutput?.tokenUsage;

            if (usage) {
              this.logger.log(
                `📊 Tokens → prompt:${usage.promptTokens} completion:${usage.completionTokens}`,
              );
            }
          },
          handleLLMError: (err) => {
            this.logger.error(`🚨 LLM Error: ${err.message}`, err.stack);
          },
        },
      ],
    });
  }

  getLLM(): ChatOpenAI {
    return this.llm;
  }
}
