import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { InjectModel } from '@nestjs/mongoose';
import { Department, DepartmentDocument } from '@shared/schemas/deparment.schema';
import {
  HierarchicalLevel,
  HierarchicalLevelDocument,
} from '@shared/schemas/hierarchical-level.schema';
import { Position, PositionDocument } from '@shared/schemas/position.schema';
import { Model } from 'mongoose';

@Injectable()
export class PositionEvents {
  private readonly logger = new Logger(PositionEvents.name);

  constructor(
    @InjectModel(Position.name) private readonly positionModel: Model<PositionDocument>,
    @InjectModel(Department.name) private readonly departmentModel: Model<DepartmentDocument>,
    @InjectModel(HierarchicalLevel.name)
    private readonly hierarchicalLevelModel: Model<HierarchicalLevelDocument>,
  ) {}

  @OnEvent('position.created')
  async handlePositionCreated(positionId: string) {
    const position = await this.positionModel.findById(positionId, {
      _id: 1,
      departmentId: 1,
      hierarchicalLevelId: 1,
    });

    if (!position) {
      this.logger.error(`Position not found: ${positionId}`);

      return;
    }

    this.logger.log(`🪲 Position created: ${position._id}`);

    await Promise.all([
      this.updateDepartmentList(positionId, position.departmentId.toString()),
      this.fillHierarchicalLevelPositionList(positionId),
    ]);
  }

  /**
   * Fill the hierarchical level list when a position is created
   * @param positionId - The position id
   * @returns Promise containing the updated hierarchical level
   * @throws Error if the hierarchical level is not found
   * @throws Error if the hierarchical level is not updated
   */
  async fillHierarchicalLevelPositionList(positionId: string) {
    try {
      const position = await this.positionModel.findById(positionId, {
        _id: 1,
        hierarchicalLevelId: 1,
      });

      if (position && position.hierarchicalLevelId) {
        const updatedHierarchicalLevel = await this.hierarchicalLevelModel.findByIdAndUpdate(
          position.hierarchicalLevelId.toString(),
          {
            $push: { positions: positionId },
          },
          { new: true },
        );

        this.logger.log(
          `🪲 Hierarchical level list updated successfully: ${updatedHierarchicalLevel.positions.length}`,
        );
      }
    } catch (error) {
      this.logger.error(error);
    }
  }

  /**
   * Update the department list when a position is created
   * @param positionId - The position id
   * @param departmentId - The department id
   * @returns Promise containing the updated department
   * @throws NotFoundException if position or department is not found
   */
  async updateDepartmentList(positionId: string, departmentId: string) {
    try {
      const [position, department] = await Promise.all([
        this.positionModel.findById(positionId, { _id: 1, departmentId: 1 }),
        this.departmentModel.exists({ _id: departmentId }),
      ]);

      if (!position) {
        this.logger.error(`POSITION_NOT_FOUND: ${positionId}`);

        return;
      }

      if (!department) {
        this.logger.error(`DEPARTMENT_NOT_FOUND: ${departmentId}`);

        return;
      }

      if (position.departmentId.toString() === departmentId) {
        const updatedDepartment = await this.departmentModel.updateOne(
          { _id: departmentId },
          { $push: { positions: positionId } },
        );

        this.logger.log(`🪲 Department position list updated successfully: ${updatedDepartment}`);
      }
    } catch (error) {
      this.logger.error(error);
    }
  }
}
