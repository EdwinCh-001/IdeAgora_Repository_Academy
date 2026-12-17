import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { EmailOutboxPayloadCrypto } from '../email/email-outbox-payload-crypto.js';
import { EmailOutboxService } from '../email/email-outbox.service.js';
import { ProjectController } from './presentation/project.controller.js';
import { ProjectFileController } from './presentation/project-file.controller.js';
import { ProjectInteractionController } from './presentation/project-interaction.controller.js';
import { PublicProjectController } from './presentation/public-project.controller.js';
import { ProjectsModule } from './projects.module.js';

describe('ProjectsModule', () => {
  it('resolves project, collaboration, file and public controllers', async () => {
    const originalSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = 'test-secret-with-at-least-thirty-two-bytes';

    try {
      const testingModule = await Test.createTestingModule({
        imports: [
          ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true }),
          ProjectsModule,
        ],
      })
        .overrideProvider(PrismaService)
        .useValue({})
        .overrideProvider(EmailOutboxService)
        .useValue({})
        .overrideProvider(EmailOutboxPayloadCrypto)
        .useValue({})
        .compile();

      expect(testingModule.get(ProjectController)).toBeDefined();
      expect(testingModule.get(ProjectFileController)).toBeDefined();
      expect(testingModule.get(ProjectInteractionController)).toBeDefined();
      expect(testingModule.get(PublicProjectController)).toBeDefined();
      expect(testingModule.get(JwtAuthGuard)).toBeDefined();
      await testingModule.close();
    } finally {
      if (originalSecret === undefined) {
        delete process.env.JWT_SECRET;
      } else {
        process.env.JWT_SECRET = originalSecret;
      }
    }
  });
});
