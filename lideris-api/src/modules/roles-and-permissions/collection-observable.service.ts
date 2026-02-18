import { Injectable, Logger } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { interval, switchMap, from, map, tap, catchError } from 'rxjs';

@Injectable()
export class CollectionObservableService {
  private readonly logger = new Logger(CollectionObservableService.name);

  private readonly excludedCollections = new Set([
    'audit_logs',
    'audit',
    'history_user_log_audits',
  ]);

  private knownCollections = new Set<string>();

  constructor(
    @InjectConnection() private readonly connection: Connection,
    private readonly eventEmitter: EventEmitter2,
  ) {
    this.startWatchingCollections();
  }

  private startWatchingCollections() {
    //every 5 hours
    interval(5 * 60 * 60 * 1000)
      .pipe(
        switchMap(() => from(this.connection.db.listCollections().toArray())),
        map((collections) => collections.map((col) => col.name)),
        tap((collectionNames) => {
          const newCollections = collectionNames.filter(
            (name) => !this.knownCollections.has(name) && !this.excludedCollections.has(name),
          );

          newCollections.forEach((name) => {
            this.knownCollections.add(name);
            this.handleNewCollection(name);
          });
        }),
        catchError((err, caught) => {
          this.logger.error('Error al obtener colecciones de MongoDB', err);

          return caught;
        }),
      )
      .subscribe();
  }

  private handleNewCollection(collectionName: string) {
    this.logger.log(`📦 Nueva colección detectada: ${collectionName}`);
    this.eventEmitter.emit('collection.detected', collectionName);
  }
}
