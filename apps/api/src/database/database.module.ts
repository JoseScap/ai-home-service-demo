import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ConstantsModule } from '../constants/constants.module';
import { ConstantsService } from '../constants/constants.service';

@Module({
  imports: [
    MongooseModule.forRootAsync({
      imports: [ConstantsModule],
      inject: [ConstantsService],
      useFactory: (constants: ConstantsService) => {
        return {
          uri: constants.mongoUri,
        };
      },
    }),
  ],
})
export class DatabaseModule {}
