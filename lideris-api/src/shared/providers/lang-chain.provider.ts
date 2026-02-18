import { Injectable, Logger } from '@nestjs/common';
import { ChatOpenAI } from '@langchain/openai';

@Injectable()
export class LangChainProvider {
  private readonly logger = new Logger(LangChainProvider.name);
  private readonly llm: ChatOpenAI;

  constructor() {
    this.llm = new ChatOpenAI({
      modelName: 'gpt-4o-mini',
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
