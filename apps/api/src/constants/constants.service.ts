import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppEnv } from './env.schema';

@Injectable()
export class ConstantsService {
  constructor(private readonly configService: ConfigService<AppEnv, true>) {}

  get port() {
    return this.configService.get('API_PORT', { infer: true });
  }

  get corsOrigins() {
    return this.configService.get('API_CORS_ORIGINS', { infer: true });
  }

  get mongoUri() {
    return this.configService.get('MONGO_URI', { infer: true });
  }

  get redisUrl() {
    return this.configService.get('REDIS_URL', { infer: true });
  }

  get openAiApiKey() {
    return this.configService.get('OPENAI_API_KEY', { infer: true });
  }

  get openAiModel() {
    return this.configService.get('OPENAI_MODEL', { infer: true });
  }

  get routerTemperature() {
    return this.configService.get('API_ROUTER_TEMPERATURE', { infer: true });
  }

  get responseDelayEnabled() {
    return this.configService.get('API_RESPONSE_DELAY_ENABLED', { infer: true });
  }

  get responseDelayBaseMs() {
    return this.configService.get('API_RESPONSE_DELAY_BASE_MS', { infer: true });
  }

  get responseDelayCharsPerSec() {
    return this.configService.get('API_RESPONSE_DELAY_CHARS_PER_SEC', { infer: true });
  }

  get responseDelayMinMs() {
    return this.configService.get('API_RESPONSE_DELAY_MIN_MS', { infer: true });
  }

  get responseDelayMaxMs() {
    return this.configService.get('API_RESPONSE_DELAY_MAX_MS', { infer: true });
  }

  get elevenLabsTtsEnabled() {
    return this.configService.get('ELEVENLABS_TTS_ENABLED', { infer: true });
  }

  get elevenLabsApiKey() {
    return this.configService.get('ELEVENLABS_API_KEY', { infer: true });
  }

  get elevenLabsVoiceId() {
    return this.configService.get('ELEVENLABS_VOICE_ID', { infer: true });
  }

  get elevenLabsOutputFormat() {
    return this.configService.get('ELEVENLABS_OUTPUT_FORMAT', { infer: true });
  }

  get elevenLabsStability() {
    return this.configService.get('ELEVENLABS_STABILITY', { infer: true });
  }

  get elevenLabsSimilarityBoost() {
    return this.configService.get('ELEVENLABS_SIMILARITY_BOOST', { infer: true });
  }

  get elevenLabsStyle() {
    return this.configService.get('ELEVENLABS_STYLE', { infer: true });
  }

  get elevenLabsUseSpeakerBoost() {
    return this.configService.get('ELEVENLABS_USE_SPEAKER_BOOST', { infer: true });
  }

  get adminUser() {
    return this.configService.get('API_ADMIN_USER', { infer: true });
  }

  get adminPass() {
    return this.configService.get('API_ADMIN_PASS', { infer: true });
  }

  get authTokenSecret() {
    return this.configService.get('API_AUTH_TOKEN_SECRET', { infer: true });
  }

  get authTokenTtlSeconds() {
    return this.configService.get('API_AUTH_TOKEN_TTL_SECONDS', { infer: true });
  }

  get messengerSupportsAudio() {
    return this.configService.get('API_MESSENGER_SUPPORTS_AUDIO', { infer: true });
  }
}
