import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  const agentChatIt = process.env.RUN_AGENT_E2E === '1' ? it : it.skip;

  agentChatIt('/agent/chat (POST)', () => {
    return request(app.getHttpServer())
      .post('/agent/chat')
      .send({ message: 'Hola, quiero ver mi carrito' })
      .expect(201);
  });
});
