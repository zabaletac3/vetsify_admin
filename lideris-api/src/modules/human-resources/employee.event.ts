import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { InjectModel } from '@nestjs/mongoose';
import { HistoryEntityType, HistoryStatus, HistoryType } from '@shared/enum/generic.enum';
import { ResendProvider } from '@shared/providers/resend.provider';
import { Document, DocumentDocument } from '@shared/schemas/document.schema';
import {
  HierarchicalLevel,
  HierarchicalLevelDocument,
} from '@shared/schemas/hierarchical-level.schema';
import { Position, PositionDocument } from '@shared/schemas/position.schema';
import {
  PurchaseWorkflowHistory,
  PurchaseWorkflowHistoryDocument,
} from '@shared/schemas/purchase-work-flow-history.schema';
import { User, UserDocument } from '@shared/schemas/user.schema';
import { Model, Types } from 'mongoose';

export interface PositionAssignmentEvent {
  userId: string;
  positionId: string;
  oldPositionId?: string;
  action: 'ADD' | 'REMOVE' | 'REPLACE';
}

@Injectable()
export class EmployeeEvent {
  private readonly logger = new Logger(EmployeeEvent.name);

  constructor(
    private readonly resendProvider: ResendProvider,
    @InjectModel(PurchaseWorkflowHistory.name)
    private readonly purchaseWorkflowHistoryModel: Model<PurchaseWorkflowHistoryDocument>,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(Document.name) private readonly documentModel: Model<DocumentDocument>,
    @InjectModel(Position.name) private readonly positionModel: Model<PositionDocument>,
    @InjectModel(HierarchicalLevel.name)
    private readonly hierarchicalLevelModel: Model<HierarchicalLevelDocument>,
  ) {}

  @OnEvent('employee.created')
  async sendWellcomeEmail(user: UserDocument, password: string) {
    try {
      const email = user.email;

      await this.resendProvider.sendGenericEmail({
        email: email,
        subject: 'Bienvenido a la plataforma Lideris',
        html: `
      <div>
        <h1>${user.name} ${user.lastName} Bienvenido a la plataforma Lideris</h1>
        <p>Tu contraseña es: ${password}</p>
        <p>Si tienes preguntas, contacta a nuestro equipo de soporte.</p>
        <p>Atentamente, Equipo de Lideris</p>
      </div>
      `,
      });

      this.logger.log('🪲 Wellcome email sent to employee', email);

      await this.fillHierarchicalEmployeeList(user._id.toString());
    } catch (error) {
      this.logger.error(error.message);
    }
  }

  /**
   * Register a history for an employee
   * @param userId - The user id
   * @param historyType - The history type
   * @param event - The event
   * @returns Promise containing the updated employee
   * @throws Error if the employee is not found
   * @throws Error if the history is not registered
   */
  @OnEvent('register.history')
  async registerHistory(userId: string, historyType: HistoryType, event: string) {
    try {
      const history = await this.purchaseWorkflowHistoryModel.create({
        entityId: new Types.ObjectId(userId),
        entityType: HistoryEntityType.EMPLOYEE,
        userId: new Types.ObjectId(userId),
        type: historyType,
        status: HistoryStatus.SUCCESS,
        event: event,
        timestamp: new Date(),
      });

      const employee = await this.userModel.findByIdAndUpdate(
        new Types.ObjectId(userId),
        {
          $push: { history: history._id },
        },
        { new: true },
      );

      this.logger.log('🟢 History registered for employee', employee.serial);
    } catch (error) {
      this.logger.error(error.message);
    }
  }

  /**
   * Register a history for a document update
   * @param documentId - The document id
   * @returns Promise containing the updated employee
   * @throws Error if the employee is not found
   * @throws Error if the history is not registered
   */
  @OnEvent('document-updated')
  async registerDocumentUpdate(documentId: string) {
    try {
      const document = await this.documentModel.findById(documentId, { _id: 1 });

      const existOnSomeEmployee = await this.userModel.findOne(
        {
          documents: { $in: [document._id] },
        },
        { _id: 1, serial: 1 },
      );

      if (!existOnSomeEmployee) {
        this.logger.log('🟢 Document not found on any employee', document._id);

        return;
      }

      const history = await this.purchaseWorkflowHistoryModel.create({
        entityId: new Types.ObjectId(document.userId),
        entityType: HistoryEntityType.EMPLOYEE,
        userId: new Types.ObjectId(document.userId),
        type: HistoryType.EDITION,
        status: HistoryStatus.SUCCESS,
        event: 'DOCUMENT_UPDATED',
        timestamp: new Date(),
      });

      const employee = await this.userModel.findByIdAndUpdate(
        existOnSomeEmployee._id,
        { $push: { history: history._id } },
        { new: true },
      );

      this.logger.log('🟢 History registered for employee', employee.serial);
    } catch (error) {
      this.logger.error(error.message);
    }
  }

  /**
   * Fill the hierarchical employee list
   * @param employeeId - The employee id
   * @returns Promise containing the updated employee
   * @throws Error if the employee is not found
   * @throws Error if the hierarchical level is not found
   */
  private async fillHierarchicalEmployeeList(employeeId: string) {
    try {
      const employee = await this.userModel.findById(employeeId, { _id: 1, position: 1 });

      if (!employee) {
        this.logger.error('🔴 Employee not found', employeeId);

        return;
      }

      const position = await this.positionModel.findById(employee.position, {
        _id: 1,
        hierarchicalLevelId: 1,
      });

      if (!position) {
        this.logger.error('🔴 Position not found', employee.position);

        return;
      }

      const hierarchicalLevel = await this.hierarchicalLevelModel.findByIdAndUpdate(
        position.hierarchicalLevelId,
        {
          $push: { users: employee._id },
        },
        { new: true },
      );

      if (!hierarchicalLevel) {
        this.logger.error('🔴 Hierarchical level not found', position.hierarchicalLevelId);

        return;
      }

      this.logger.log('🪲 Hierarchical level filled for employee', employee._id);
    } catch (error) {
      this.logger.error(error.message);
    }
  }

  /**
   * Handle the position assignment
   * @param event - The event
   * @returns Promise containing the updated employee
   * @throws Error if the action is unknown
   * @throws Error if the old position id is required for REPLACE action
   */
  @OnEvent('user.position.assigned')
  async handlePositionAssignment(event: PositionAssignmentEvent) {
    const { userId, positionId, oldPositionId, action } = event;

    this.logger.log(
      `🔄 Processing position assignment - Action: ${action}, User: ${userId}, Position: ${positionId}`,
    );

    try {
      const actionHandlers: Record<string, () => Promise<void>> = {
        ADD: () => this.handleAddPosition(userId, positionId),
        REMOVE: () => this.handleRemovePosition(userId, positionId),
        REPLACE: () => {
          if (!oldPositionId) {
            this.logger.error('oldPositionId is required for REPLACE action');

            return;
          }

          return this.handleReplacePosition(userId, positionId, oldPositionId);
        },
      };

      const handler = actionHandlers[action];

      if (!handler) {
        this.logger.error(`Unknown action: ${action}`);

        return;
      }

      await handler();

      this.logger.log(`✅ Position assignment processed successfully`);
    } catch (error) {
      this.logger.error(`❌ Error processing position assignment: ${error.message}`, error.stack);
    }
  }

  /**
   * ADD: Fill the hierarchical employee list
   * @param userId - The user id
   * @param positionId - The position id
   * @returns Promise containing the updated employee
   * @throws Error if the position has no hierarchical level assigned
   * @throws Error if the user is already in the hierarchical level
   */
  private async handleAddPosition(userId: string, positionId: string): Promise<void> {
    const position = await this.positionModel.findById(positionId, {
      _id: 1,
      hierarchicalLevelId: 1,
    });

    if (!position?.hierarchicalLevelId) {
      this.logger.warn(`Position ${positionId} has no hierarchical level assigned`);

      return;
    }

    const levelId = position.hierarchicalLevelId.toString();

    // Check if the user is already in the level
    const levelHasUser = await this.hierarchicalLevelModel.exists({
      _id: levelId,
      users: userId,
    });

    if (!levelHasUser) {
      await this.hierarchicalLevelModel.findByIdAndUpdate(levelId, {
        $addToSet: { users: userId },
      });

      this.logger.log(`➕ User ${userId} added to hierarchical level ${levelId}`);
    } else {
      this.logger.log(`User ${userId} already exists in hierarchical level ${levelId}`);
    }
  }

  /**
   * REMOVE: Remove the user from the hierarchical level if they have no other positions in that level
   * @param userId - The user id
   * @param positionId - The position id
   * @returns Promise containing the updated employee
   * @throws Error if the position has no hierarchical level assigned
   * @throws Error if the user is not in the hierarchical level
   */
  private async handleRemovePosition(userId: string, positionId: string): Promise<void> {
    const position = await this.positionModel.findById(positionId, {
      _id: 1,
      hierarchicalLevelId: 1,
    });

    if (!position?.hierarchicalLevelId) {
      this.logger.warn(`Position ${positionId} has no hierarchical level assigned`);

      return;
    }

    const levelId = position.hierarchicalLevelId.toString();

    // Check if the user has other positions in the same hierarchical level
    const hasOtherPositionsInLevel = await this.userHasOtherPositionsInLevel(
      userId,
      levelId,
      positionId,
    );

    if (!hasOtherPositionsInLevel) {
      await this.hierarchicalLevelModel.findByIdAndUpdate(levelId, {
        $pull: { users: userId },
      });

      this.logger.log(
        `➖ User ${userId} removed from hierarchical level ${levelId} (no other positions)`,
      );
    } else {
      this.logger.log(`User ${userId} kept in hierarchical level ${levelId} (has other positions)`);
    }
  }

  /**
   * REPLACE: Remove the user from the old hierarchical level (if applicable) and add to the new hierarchical level
   * @param userId - The user id
   * @param newPositionId - The new position id
   * @param oldPositionId - The old position id
   * @returns Promise containing the updated employee
   * @throws Error if the new position has no hierarchical level assigned
   * @throws Error if the old position has no hierarchical level assigned
   * @throws Error if the user is already in the new hierarchical level
   */
  private async handleReplacePosition(
    userId: string,
    newPositionId: string,
    oldPositionId: string,
  ): Promise<void> {
    const [newPosition, oldPosition] = await Promise.all([
      this.positionModel.findById(newPositionId, { _id: 1, hierarchicalLevelId: 1 }),
      this.positionModel.findById(oldPositionId, { _id: 1, hierarchicalLevelId: 1 }),
    ]);

    if (!newPosition?.hierarchicalLevelId || !oldPosition?.hierarchicalLevelId) {
      this.logger.warn('One or both positions have no hierarchical level assigned');

      return;
    }

    const newLevelId = newPosition.hierarchicalLevelId.toString();
    const oldLevelId = oldPosition.hierarchicalLevelId.toString();

    // Case 1: Same hierarchical level - do nothing
    if (newLevelId === oldLevelId) {
      this.logger.log(
        `🔄 User ${userId} replaced position within same hierarchical level ${newLevelId}`,
      );

      return;
    }

    // Case 2: Different hierarchical levels
    this.logger.log(`🔄 User ${userId} changing from level ${oldLevelId} to level ${newLevelId}`);

    // Remove the user from the old level if they have no other positions in that level
    const hasOtherPositionsInOldLevel = await this.userHasOtherPositionsInLevel(
      userId,
      oldLevelId,
      oldPositionId,
    );

    if (!hasOtherPositionsInOldLevel) {
      await this.hierarchicalLevelModel.findByIdAndUpdate(oldLevelId, {
        $pull: { users: userId },
      });

      this.logger.log(`➖ User ${userId} removed from old level ${oldLevelId}`);
    } else {
      this.logger.log(`User ${userId} kept in old level ${oldLevelId} (has other positions)`);
    }

    // Add the user to the new level if they are not in it
    const newLevelHasUser = await this.hierarchicalLevelModel.exists({
      _id: newLevelId,
      users: userId,
    });

    if (!newLevelHasUser) {
      await this.hierarchicalLevelModel.findByIdAndUpdate(newLevelId, {
        $addToSet: { users: userId },
      });

      this.logger.log(`➕ User ${userId} added to new level ${newLevelId}`);
    } else {
      this.logger.log(`User ${userId} already exists in new level ${newLevelId}`);
    }
  }

  /**
   * Check if a user has other positions in the same hierarchical level
   * @param userId - The user id
   * @param levelId - The hierarchical level id
   * @param excludePositionId - The position id to exclude
   * @returns Promise containing a boolean indicating if the user has other positions in the level
   * @throws Error if the user has no positions
   * @throws Error if the user has no positions in the level
   * @throws Error if the user has no positions in the level
   */
  private async userHasOtherPositionsInLevel(
    userId: string,
    levelId: string,
    excludePositionId: string,
  ): Promise<boolean> {
    const user = await this.userModel.findById(userId, { position: 1 }).lean();

    if (!user?.position?.length) {
      return false;
    }

    // Get all the positions of the user (except the excluded one)
    const userPositionIds = user.position
      .filter((pos) => pos.toString() !== excludePositionId)
      .map((pos) => new Types.ObjectId(pos.toString()));

    if (userPositionIds.length === 0) {
      return false;
    }

    // Check if any of those positions belong to the same hierarchical level
    const positionsInSameLevel = await this.positionModel.countDocuments({
      _id: { $in: userPositionIds },
      hierarchicalLevelId: new Types.ObjectId(levelId),
    });

    return positionsInSameLevel > 0;
  }
}
