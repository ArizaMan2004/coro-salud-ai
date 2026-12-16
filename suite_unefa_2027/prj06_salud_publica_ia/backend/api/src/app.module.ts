import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from './connectors/database/database.module';
import { CatalogModule } from './modules/catalog/catalog.module';
import { EpidemiologyModule } from './modules/epidemiology/epidemiology.module';
import { OrientationModule } from './modules/orientation/orientation.module';
import { HealthController } from './health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: ['../../.env.development.local', '.env'] }),
    DatabaseModule,
    CatalogModule,
    OrientationModule,
    EpidemiologyModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
