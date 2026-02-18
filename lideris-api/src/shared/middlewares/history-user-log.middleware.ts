import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection, Types } from 'mongoose';
import { Request, Response } from 'express';
import { decodeJWTToken } from '@shared/utils/decode-jwt.util';
import { CreateHistoryLogDto } from '@shared/dtos/history-user-log/create-history-log.dto';

@Injectable()
export class HistoryUserLogMiddleware implements NestMiddleware {
  private readonly logger = new Logger(HistoryUserLogMiddleware.name);
  private dbChangeStream: any;

  constructor(@InjectConnection() private readonly connection: Connection) {}

  /**
   * Get the user from the token
   * @param token - The token to get the user from
   * @returns The user
   */
  async getRequestUser(token: string): Promise<any> {
    try {
      const formattedToken = token.split(' ')[1];

      if (!formattedToken) {
        this.logger.error('Invalid token');

        return null;
      }

      const requestUser = decodeJWTToken(formattedToken);
      const userCollection = this.connection.collection('users');
      const user = await userCollection.findOne({ _id: new Types.ObjectId(requestUser.id) });

      if (!user) {
        this.logger.error('User not found');
      }

      return user;
    } catch (error) {
      this.logger.error(`Error getting user: ${error}`);

      return null;
    }
  }

  /**
   * Middleware to log the history of the user
   * @param req - The request
   * @param res - The response
   * @param next - The next function
   */
  async use(req: Request, res: Response, next: () => void) {
    try {
      if (req.method === 'GET' || !req.headers.authorization) {
        return next();
      }

      const user = await this.getRequestUser(req.headers.authorization);

      if (!user) {
        return next();
      }

      if (!this.dbChangeStream) {
        const auditCollection = this.connection.collection('history_user_log_audits');

        this.dbChangeStream = this.connection.db.watch([], {
          fullDocument: 'updateLookup',
          fullDocumentBeforeChange: 'whenAvailable',
        });

        this.dbChangeStream.on('change', async (change: any) => {
          // Skip changes in the audit collection to prevent recursive auditing
          if (change.ns.coll === 'history_user_log_audits') return;

          this.logger.log(
            `✅ Changes detected in collection 👉 ${change.ns.coll} -  URL:${req.url} - ${req.method}`,
          );
          this.logger.log(`✅ operationType 👉 ${change.operationType}`);

          // Create audit object
          const auditing: CreateHistoryLogDto = {
            changeBy: {
              userId: user._id.toString(),
              userRole: user.role,
            },
            operationType: change.operationType,
            documentAffected: {
              collectionName: change.ns.coll,
              collectionKey: change.documentKey,
              oldData: change.fullDocumentBeforeChange || '',
              ...(change.operationType === 'update'
                ? {
                    newData: change.updateDescription?.updatedFields || {},
                    removeData: change.updateDescription?.removedFields || [],
                    truncateData: change.updateDescription?.truncatedArrays || [],
                  }
                : change.operationType === 'delete'
                  ? {
                      newData: null,
                      removeData: change.fullDocumentBeforeChange || null,
                      truncateData: [],
                    }
                  : {
                      newData: change.fullDocument || null,
                      removeData: [],
                      truncateData: [],
                    }),
            },
            affectedTime: change.wallTime,
          };

          // Save audit object in audit collection
          try {
            await auditCollection.insertOne(auditing);
          } catch (insertError) {
            this.logger.error(`Error inserting in audit collection: ${insertError}`);
          }
        });

        this.dbChangeStream.on('error', (error) => {
          this.logger.error(`Error in database change stream: ${error}`);
          this.dbChangeStream.close();
        });
      }

      next();
    } catch (error) {
      this.logger.error(`Error executing HistoryUserLogMiddleware: ${error}`);
    }
  }
}
